import { access } from "node:fs/promises";
import { execSync } from "node:child_process";
import { buildTicketOnlyPathsReport, resolveImplementationRepo } from "./workstore-paths.js";
import { runPrGates } from "./pr-gates.js";

async function pathOk(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function checkTicketArtifacts(ctx, code) {
  const paths = await buildTicketOnlyPathsReport({ ctx, code });
  const artifacts = {
    detail: paths.detail_exists,
    pull: paths.pull_exists,
    plan: paths.plan_exists,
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

export async function runStageCheckImplement({ ctx, code, cwd }) {
  const { artifacts, blockers, paths } = await checkTicketArtifacts(ctx, code);
  const issues = [...blockers];
  if (!artifacts.plan) issues.push("missing plan.md");
  const repoRoot = resolveImplementationRepo(ctx) ?? cwd;
  let gates = null;
  if (repoRoot) {
    try {
      gates = await runPrGates({ cwd: repoRoot, mode: "fast", skipVerify: false });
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
  const repoRoot = cwd;
  if (repoRoot) {
    try {
      const out = execSync("git rev-parse --abbrev-ref HEAD", { cwd: repoRoot, encoding: "utf8" }).trim();
      if (out) {
        try {
          const ahead = execSync(`git rev-list --count @{u}..HEAD 2>/dev/null || echo 0`, {
            cwd: repoRoot,
            encoding: "utf8",
            shell: true,
          }).trim();
          if (ahead !== "0") issues.push(`${ahead} commit(s) not pushed to upstream`);
        } catch {
          issues.push("branch has no upstream (push required)");
        }
      }
    } catch {
      issues.push("not a git repository for deliver check");
    }
    try {
      execSync("gh pr view --json state,url", { cwd: repoRoot, encoding: "utf8", stdio: "pipe" });
    } catch {
      issues.push("no open PR on current branch (gh pr view failed or gh missing)");
    }
  }
  const onHandoff = ctx.config.ticket?.comment?.on_handoff ?? "ask";
  const ok = issues.length === 0;
  return {
    stage: "deliver",
    ok,
    issues,
    artifacts: acceptance.artifacts,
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

export async function runTicketStageCheck({ ctx, code, stage, cwd }) {
  const key = parseCheckStage(stage);
  const fn = STAGES[key];
  if (!fn) throw new Error(`Unknown stage "${stage}". Use implement, acceptance, or deliver.`);
  return fn({ ctx, code, cwd });
}

export async function runTicketStatus({ ctx, code, cwd }) {
  const { artifacts, blockers } = await checkTicketArtifacts(ctx, code);
  const stages = {};
  for (const name of ["implement", "acceptance", "deliver"]) {
    stages[name] = await runTicketStageCheck({ ctx, code, stage: name, cwd });
  }
  const firstFail = ["implement", "acceptance", "deliver"].find((s) => !stages[s].ok);
  let next_action = "pull";
  if (artifacts.detail && artifacts.pull && !artifacts.plan) next_action = "plan";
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
      Object.entries(stages).map(([k, v]) => [k, { ok: v.ok, issues: v.issues }]),
    ),
    next_action,
  };
}