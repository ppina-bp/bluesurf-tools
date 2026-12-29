import { readFile } from "node:fs/promises";
import { execSync } from "node:child_process";
import path from "node:path";
import { readTomlFile } from "./config/toml.js";
import {
  auditAgentsMdForPhase3,
  parseMonorepoCwd,
  parseVerifyCommands,
} from "./agents-md.js";
import { projectConfigPath } from "./paths.js";
import { loadMergedConfig } from "./config/load.js";

const TICKET_SUFFIX = /\([A-Z][A-Z0-9]*-\d+\)$/;

/** Merged config: when false, skip (CODE) suffix checks on branch commits. */
export function shouldEnforceCommitSubjects(config) {
  return config?.ticket?.commit_subject_prefix !== false;
}

export function checkCommitSubjects(subjects, projectCode) {
  const issues = [];
  if (subjects.length === 0) {
    issues.push("no commits on branch since merge-base (empty PR?)");
    return issues;
  }
  const prefix = projectCode ? `${projectCode}-` : null;
  for (const subject of subjects) {
    if (!TICKET_SUFFIX.test(subject.trim())) {
      issues.push(`commit subject missing (CODE) suffix: ${subject.slice(0, 80)}`);
      continue;
    }
    if (prefix && !subject.includes(`(${prefix}`)) {
      issues.push(`commit subject (${projectCode}-…) expected for this repo: ${subject.slice(0, 80)}`);
    }
  }
  return issues;
}

export function gitCommitSubjectsSinceBase(repoRoot, baseRef) {
  const base = execSync(`git merge-base HEAD ${baseRef}`, { cwd: repoRoot, encoding: "utf8" }).trim();
  const out = execSync(`git log --format=%s ${base}..HEAD`, { cwd: repoRoot, encoding: "utf8" });
  return out.split("\n").map((s) => s.trim()).filter(Boolean);
}

export async function runVerifyCommands(repoRoot, commands, cwdRelative) {
  const cwd = path.join(repoRoot, cwdRelative === "." ? "" : cwdRelative);
  const failures = [];
  for (const command of commands) {
    try {
      execSync(command, { cwd, encoding: "utf8", stdio: "pipe", shell: true });
    } catch (error) {
      const code = error.status ?? 1;
      const stderr = (error.stderr ?? error.message ?? "").toString().slice(0, 500);
      failures.push({ command, code, stderr });
    }
  }
  return failures;
}

export async function runPrGates({
  cwd,
  baseRef = "origin/dev",
  mode = "full",
  skipVerify = false,
}) {
  const repoRoot = path.resolve(cwd);
  const issues = [];
  const ok = [];

  let projectCode = "";
  try {
    const doc = await readTomlFile(projectConfigPath(repoRoot));
    projectCode = String(doc?.project_code ?? "").trim();
    if (projectCode) ok.push(`project_code: ${projectCode}`);
  } catch {
    issues.push("missing .surf/project.toml — run bluesurf repo init");
  }

  let agentsMd = "";
  try {
    agentsMd = await readFile(path.join(repoRoot, "AGENTS.md"), "utf8");
    ok.push("AGENTS.md loaded");
  } catch {
    issues.push("AGENTS.md missing");
    return { ok, issues, warnings: [] };
  }

  const audit = auditAgentsMdForPhase3(agentsMd);
  issues.push(...audit.issues);
  const warnings = [...audit.warnings];

  let enforceCommitSubjects = true;
  try {
    const { config } = await loadMergedConfig({ cwd: repoRoot, requireProjectCode: false });
    enforceCommitSubjects = shouldEnforceCommitSubjects(config);
    if (!enforceCommitSubjects) {
      warnings.push("ticket.commit_subject_prefix = false — skipping (CODE) commit subject checks");
    }
  } catch {
    /* keep default enforce */
  }

  try {
    const subjects = gitCommitSubjectsSinceBase(repoRoot, baseRef);
    ok.push(`${subjects.length} commit(s) since merge-base with ${baseRef}`);
    if (enforceCommitSubjects) {
      issues.push(...checkCommitSubjects(subjects, projectCode));
    }
  } catch (error) {
    issues.push(`git commit check failed: ${error.message ?? error}`);
  }

  if (!skipVerify) {
    const { full, fast } = parseVerifyCommands(agentsMd);
    const cmds = mode === "fast" ? fast : full;
    const cwdRel = parseMonorepoCwd(agentsMd);
    if (cmds.length === 0) {
      warnings.push(`no ${mode} Verify commands parsed from AGENTS.md — skip or fill Verify table`);
    } else {
      const failures = await runVerifyCommands(repoRoot, cmds, cwdRel);
      if (failures.length) {
        for (const f of failures) {
          issues.push(`verify failed (${f.code}): ${f.command}`);
        }
      } else {
        ok.push(`ran ${cmds.length} ${mode} verify command(s) in ${cwdRel}`);
      }
    }
  }

  return { ok, issues, warnings };
}