import path from "node:path";
import { buildTicketOnlyPathsReport, resolveImplementationRepo } from "./workstore-paths.js";
import {
  diagnoseLaneImplementRequirements,
  diagnoseLaneNextAction,
  isDiagnoseLanePullManifest,
  readDiagnoseOutcome,
  readPullManifestJson,
} from "./diagnose-lane-check.js";
import { runPrGates } from "./pr-gates.js";
import {
  runDeliverGitChecks,
  checksToIssues,
  checksAllPass,
} from "./deliver-git-checks.js";

export async function checkTicketArtifacts(ctx, code) {
  const paths = await buildTicketOnlyPathsReport({ ctx, code });
  const artifacts = {
    detail: paths.detail_exists,
    pull: paths.pull_exists,
    plan: paths.plan_exists,
    diagnose_context: paths.diagnose_context_exists,
    investigation: paths.investigation_exists,
    diagnose_outcome: paths.diagnose_outcome_exists,
    implementation_log: paths.implementation_log_exists,
    validation: paths.validation_exists,
    latest_run: Boolean(paths.latest_validation_run),
    report: paths.report_exists ?? false,
    surf_comment_draft: paths.surf_comment_draft_exists ?? false,
    comment_preview: paths.comment_preview_exists ?? false,
  };
  const blockers = [];
  if (!artifacts.detail) blockers.push("missing detail.md (pull first)");
  if (!artifacts.pull) blockers.push("missing pull.json");
  return { paths, artifacts, blockers };
}

export async function runStageCheckImplement({
  ctx,
  code,
  cwd,
  baseRef = "origin/dev",
  mode = "fast",
  skipVerify = false,
}) {
  const { artifacts, blockers, paths } = await checkTicketArtifacts(ctx, code);
  const issues = [...blockers];
  if (!artifacts.plan) issues.push("missing plan.md");
  const pullManifest = await readPullManifestJson(paths.pull_path);
  const diagnoseLane = isDiagnoseLanePullManifest(pullManifest);
  const outcome = await readDiagnoseOutcome(paths.diagnose_outcome_path);
  const diagnoseReq = diagnoseLaneImplementRequirements({
    diagnoseLane,
    outcome,
    hasContext: artifacts.diagnose_context,
    hasInvestigation: artifacts.investigation,
  });
  issues.push(...diagnoseReq.issues);
  const repoRoot = resolveImplementationRepo(ctx) ?? cwd;
  let gates = null;
  if (repoRoot) {
    try {
      gates = await runPrGates({ cwd: repoRoot, baseRef, mode, skipVerify });
      issues.push(...gates.issues);
    } catch (error) {
      issues.push(`pr-gates: ${error.message ?? error}`);
    }
  } else {
    issues.push("no implementation repo resolved for verify");
  }
  const ok = issues.length === 0;
  return {
    stage: "implement",
    ok,
    issues,
    artifacts,
    gates,
    pr_gates: { baseRef, mode, skipVerify },
    diagnose_lane: diagnoseLane,
  };
}

export async function runStageCheckAcceptance({ ctx, code }) {
  const { artifacts, blockers } = await checkTicketArtifacts(ctx, code);
  const issues = [...blockers];
  if (!artifacts.validation) issues.push("missing validation/");
  if (!artifacts.latest_run) issues.push("missing validation/latest-run.txt");
  if (!artifacts.report) issues.push("missing validation run report.md");
  if (!artifacts.surf_comment_draft) issues.push("missing surf-comment-draft.md");
  if (!artifacts.comment_preview) issues.push("missing comment-preview.txt (Phase 4 preview)");
  const ok = issues.length === 0;
  return { stage: "acceptance", ok, issues, artifacts };
}

export async function runStageCheckDeliver({ ctx, code, cwd }) {
  const acceptance = await runStageCheckAcceptance({ ctx, code });
  const issues = [...acceptance.issues];
  const { paths, artifacts } = await checkTicketArtifacts(ctx, code);
  const repoRoot = resolveImplementationRepo(ctx) ?? cwd;
  const agentsMdPath = ctx.projectRoot ? path.join(ctx.projectRoot, "AGENTS.md") : null;
  const checks = await runDeliverGitChecks({
    repoRoot,
    ctx,
    code,
    paths,
    agentsMdPath,
  });
  issues.push(...checksToIssues(checks));
  const onHandoff = ctx.config.ticket?.comment?.on_handoff ?? "ask";
  const ok = issues.length === 0 && checksAllPass(checks);
  return {
    stage: "deliver",
    ok,
    issues,
    checks,
    artifacts: acceptance.artifacts ?? artifacts,
    comment_on_handoff: onHandoff,
  };
}

const STAGES = {
  implement: runStageCheckImplement,
  acceptance: runStageCheckAcceptance,
  deliver: runStageCheckDeliver,
};

export function parseCheckStage(raw) {
  const s = String(raw ?? "").toLowerCase();
  if (s === "test" || s === "functional-test" || s === "functional_test") return "acceptance";
  return s;
}

export function parseCheckGateFlags(argv) {
  let baseRef = "origin/dev";
  let mode;
  let skipVerify = false;
  let stage;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--base" || a === "--base-ref") {
      baseRef = argv[++i] ?? baseRef;
      continue;
    }
    if (a === "--mode" && argv[i + 1]) {
      mode = argv[++i];
      continue;
    }
    if (a === "--skip-verify") {
      skipVerify = true;
      continue;
    }
    if (!a.startsWith("-") && !stage) {
      stage = a;
      continue;
    }
  }
  return { stage, baseRef, mode, skipVerify };
}

export async function runTicketStageCheck({ ctx, code, stage, cwd, baseRef, mode, skipVerify }) {
  const key = parseCheckStage(stage);
  const fn = STAGES[key];
  if (!fn) throw new Error(`Unknown stage "${stage}". Use implement, acceptance, or deliver.`);
  if (key === "implement") {
    return fn({
      ctx,
      code,
      cwd,
      baseRef: baseRef ?? "origin/dev",
      mode: mode ?? "fast",
      skipVerify: Boolean(skipVerify),
    });
  }
  return fn({ ctx, code, cwd });
}

export async function runTicketStatus({ ctx, code, cwd }) {
  const { artifacts, blockers, paths } = await checkTicketArtifacts(ctx, code);
  const pullManifest = await readPullManifestJson(paths.pull_path);
  const diagnoseLane = isDiagnoseLanePullManifest(pullManifest);
  const outcome = await readDiagnoseOutcome(paths.diagnose_outcome_path);
  const stages = {};
  for (const name of ["implement", "acceptance", "deliver"]) {
    stages[name] = await runTicketStageCheck({ ctx, code, stage: name, cwd });
  }
  const firstFail = ["implement", "acceptance", "deliver"].find((s) => !stages[s].ok);
  let next_action = "pull";
  const diagnoseNext = diagnoseLaneNextAction({
    diagnoseLane,
    outcome,
    hasContext: artifacts.diagnose_context,
    hasInvestigation: artifacts.investigation,
    hasPlan: artifacts.plan,
  });
  if (diagnoseNext) next_action = diagnoseNext;
  else if (artifacts.detail && artifacts.pull && !artifacts.plan) next_action = "plan";
  else if (artifacts.plan && firstFail === "implement") next_action = "implement";
  else if (firstFail === "acceptance") next_action = "acceptance";
  else if (firstFail === "deliver") next_action = "deliver";
  else if (!firstFail) next_action = "done_or_handoff";
  const ok = !firstFail && blockers.length === 0;
  return {
    schema_version: 1,
    ok,
    code,
    artifacts,
    blockers,
    stages: Object.fromEntries(
      Object.entries(stages).map(([k, v]) => [
        k,
        {
          ok: v.ok,
          issues: v.issues,
          ...(v.checks ? { checks: v.checks } : {}),
        },
      ]),
    ),
    next_action,
    diagnose_lane: diagnoseLane,
    pull_warnings: pullManifest?.warnings ?? [],
  };
}