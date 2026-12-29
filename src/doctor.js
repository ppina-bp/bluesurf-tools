import { access, readFile } from "node:fs/promises";
import { execSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { loadMergedConfig } from "./config/load.js";
import { readTomlFile } from "./config/toml.js";
import { pathExists, projectConfigPath } from "./paths.js";
import { resolveProjectContext } from "./project-context.js";
import { loadRuntimeContext } from "./runtime-context.js";
import { sessionPaths } from "./runtime-context.js";
import { cursorHasOfficialMcp } from "./mcp/query-actions.js";
import { auditAgentsMdForPhase3 } from "./agents-md.js";
import { appendProjectSetupHint } from "./project-setup-hint.js";
import { buildDoctorPhases } from "./doctor-phases.js";

export async function runDoctor({ home = os.homedir(), cwd = process.cwd() } = {}) {
  const issues = [];
  const warnings = [];
  const ok = [];
  let workstoreRoot;

  try {
    if (process.platform === "win32") {
      execSync("where bluesurf", { stdio: "pipe" });
    } else {
      execSync("command -v bluesurf", { stdio: "pipe", shell: true });
    }
    ok.push("bluesurf is on PATH");
  } catch {
    issues.push("bluesurf not on PATH — run npm link from this repo or npm i -g @bluepeople/bluesurf");
  }

  const { projectRoot, inGitWorktree } = await resolveProjectContext(cwd);
  if (inGitWorktree && !projectRoot) {
    issues.push(
      "No .surf/project.toml at the git repository root — run bluesurf repo init in the repo root",
    );
  }
  const projectPath = projectRoot ? projectConfigPath(projectRoot) : null;
  const hasProjectToml = projectPath ? await pathExists(projectPath) : false;

  let agentsAudit;
  let config;
  let deprecatedGlobalProjectCode;
  try {
    ({ config, deprecatedGlobalProjectCode } = await loadMergedConfig({ cwd, home, requireProjectCode: false }));
    ok.push("configuration loaded");
  } catch (error) {
    issues.push(`config load failed: ${error.message}`);
    return { ok, issues, warnings, projectRoot, workstoreRoot };
  }

  if (deprecatedGlobalProjectCode) {
    issues.push(
      `Remove surf.project_code = "${deprecatedGlobalProjectCode}" from ~/.config/bluesurf/config.toml (set project_code in each repo's .surf/project.toml).`,
    );
  }

  if (projectRoot) {
    if (!hasProjectToml) {
      issues.push("No .surf/project.toml in this repo — run bluesurf repo init");
    } else {
      try {
        const doc = await readTomlFile(projectPath);
        if (!String(doc?.project_code ?? "").trim()) {
          issues.push(".surf/project.toml is missing project_code");
        } else {
          ok.push(`project code: ${String(doc.project_code).trim()}`);
        }
      } catch (error) {
        issues.push(`project.toml: ${error.message ?? String(error)}`);
      }
    }
    const agentsPath = path.join(projectRoot, "AGENTS.md");
    if (await pathExists(agentsPath)) {
      ok.push("AGENTS.md present");
      try {
        const agentsMd = await readFile(agentsPath, "utf8");
        const audit = auditAgentsMdForPhase3(agentsMd);
        agentsAudit = audit;
        for (const line of audit.issues) issues.push(`AGENTS.md: ${line}`);
        for (const line of audit.warnings) warnings.push(`AGENTS.md: ${line}`);
        if (audit.issues.length === 0 && audit.warnings.length === 0) {
          ok.push("AGENTS.md Phase 3 sections look filled");
        } else {
          warnings.push(...appendProjectSetupHint([], audit));
        }
      } catch (error) {
        warnings.push(`AGENTS.md audit failed: ${error.message ?? error}`);
      }
    } else {
      issues.push("AGENTS.md missing at project root — run bluesurf repo init");
    }
  }

  if (hasProjectToml || process.env.BLUESURF_PROJECT?.trim()) {
    try {
      const ctx = await loadRuntimeContext({ cwd, home });
      await access(ctx.workstore.root);
      workstoreRoot = ctx.workstore.root;
      ok.push(`workstore root: ${ctx.workstore.root}`);
    } catch (error) {
      issues.push(error.message ?? String(error));
    }
  } else if (config.workstore?.kind === "path" && config.workstore?.root?.trim()) {
    try {
      workstoreRoot = path.resolve(config.workstore.root.trim());
      await access(workstoreRoot);
      ok.push(`workstore root: ${workstoreRoot}`);
    } catch (error) {
      issues.push(error.message ?? String(error));
    }
  }

  const session = await sessionPaths(home);
  try {
    await access(session.cookieJarPath);
    ok.push(`session: ${session.cookieJarPath}`);
  } catch {
    issues.push("no saved session — run bluesurf login");
  }

  const harnesses = config.harnesses?.enabled ?? [];
  if (harnesses.includes("cursor")) {
    if (await cursorHasOfficialMcp(home)) {
      ok.push("Cursor MCP: bluesurf mcp registered");
    } else {
      issues.push("Cursor enabled but MCP not registered — run bluesurf setup or bluesurf upgrade");
    }
  }

  const major = Number(process.versions.node.split(".")[0]);
  if (major < 22) {
    issues.push(
      `Node ${process.version}: use Node 22.20+ for skills@latest (setup pins older skills on Node < 22).`,
    );
  } else {
    ok.push(`Node ${process.version}`);
  }

  return { ok, issues, warnings, projectRoot, workstoreRoot, agentsAudit };
}

export const DOCTOR_SCHEMA_VERSION = 1;

export function formatDoctorReport(report) {
  const warnings = report.warnings ?? [];
  return {
    schema_version: DOCTOR_SCHEMA_VERSION,
    ok: report.issues.length === 0,
    checks: { ok: report.ok, issues: report.issues, warnings },
    phases: buildDoctorPhases({ report, agentsAudit: report.agentsAudit }),
    project_root: report.projectRoot ?? null,
    workstore_root: report.workstoreRoot ?? null,
  };
}