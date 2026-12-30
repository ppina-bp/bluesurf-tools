import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { parseTicketKey } from "./model.js";

async function pathExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

/**
 * Absolute paths bundle for pull.json (no exists flags).
 */
export function resolveImplementationRepo(ctx) {
  const { workstore, projectRoot } = ctx;
  if (workstore.repoRoot) return path.resolve(workstore.repoRoot);
  if (projectRoot) return path.resolve(projectRoot);
  return null;
}

export function buildTicketPathsBundle({ ctx, code }) {
  parseTicketKey(code);
  const { vault } = ctx;
  return {
    implementation_repo: resolveImplementationRepo(ctx),
    workstore_root: path.resolve(ctx.workstore.root),
    ticket_dir: vault.ticketDir(code),
    detail_path: vault.notePath(code),
    pull_path: vault.pullManifestPath(code),
    plan_path: vault.planPath(code),
    implementation_log_path: vault.implementationLogPath(code),
    diagnose_context_path: vault.diagnoseContextPath(code),
    investigation_path: vault.investigationPath(code),
    diagnose_outcome_path: vault.diagnoseOutcomePath(code),
    validation_dir: vault.validationDir(code),
  };
}

/**
 * Machine-readable workstore layout for `bluesurf paths --json`.
 */
export async function buildWorkstorePathsReport({ ctx, code }) {
  const { workstore } = ctx;

  const report = {
    schema_version: 1,
    ok: true,
    implementation_repo: resolveImplementationRepo(ctx),
    project_code: workstore.projectCode,
    workstore_root: path.resolve(workstore.root),
    tickets_dir: workstore.ticketsDir,
    sprints_dir: workstore.sprintsDir,
    workstore_kind: workstore.kind,
  };

  if (!code) return report;

  parseTicketKey(code);
  const { vault } = ctx;
  const ticketDir = vault.ticketDir(code);
  const detailPath = vault.notePath(code);
  const pullPath = vault.pullManifestPath(code);
  const planPath = vault.planPath(code);
  const implementationLogPath = vault.implementationLogPath(code);
  const diagnoseContextPath = vault.diagnoseContextPath(code);
  const investigationPath = vault.investigationPath(code);
  const diagnoseOutcomePath = vault.diagnoseOutcomePath(code);
  const validationDir = vault.validationDir(code);

  const [
    detailExists,
    pullExists,
    planExists,
    logExists,
    diagnoseContextExists,
    investigationExists,
    diagnoseOutcomeExists,
    validationExists,
  ] = await Promise.all([
    pathExists(detailPath),
    pathExists(pullPath),
    pathExists(planPath),
    pathExists(implementationLogPath),
    pathExists(diagnoseContextPath),
    pathExists(investigationPath),
    pathExists(diagnoseOutcomePath),
    pathExists(validationDir),
  ]);

  return {
    ...report,
    ticket_dir: ticketDir,
    detail_path: detailPath,
    detail_exists: detailExists,
    pull_path: pullPath,
    pull_exists: pullExists,
    plan_path: planPath,
    plan_exists: planExists,
    implementation_log_path: implementationLogPath,
    implementation_log_exists: logExists,
    diagnose_context_path: diagnoseContextPath,
    diagnose_context_exists: diagnoseContextExists,
    investigation_path: investigationPath,
    investigation_exists: investigationExists,
    diagnose_outcome_path: diagnoseOutcomePath,
    diagnose_outcome_exists: diagnoseOutcomeExists,
    validation_dir: validationDir,
    validation_exists: validationExists,
  };
}

export async function readLatestValidationRunName(validationDir) {
  try {
    const latestPath = path.join(validationDir, "latest-run.txt");
    const name = (await readFile(latestPath, "utf8")).trim();
    return name || null;
  } catch {
    return null;
  }
}

/**
 * Ticket-scoped paths (no workstore_root); includes latest validation run when present.
 */
export async function buildTicketOnlyPathsReport({ ctx, code }) {
  parseTicketKey(code);
  const { vault } = ctx;
  const validationDir = vault.validationDir(code);
  const latestRun = await readLatestValidationRunName(validationDir);
  const validationRunDir = latestRun ? path.join(validationDir, latestRun) : null;

  const paths = {
    detail_path: vault.notePath(code),
    pull_path: vault.pullManifestPath(code),
    plan_path: vault.planPath(code),
    implementation_log_path: vault.implementationLogPath(code),
    diagnose_context_path: vault.diagnoseContextPath(code),
    investigation_path: vault.investigationPath(code),
    diagnose_outcome_path: vault.diagnoseOutcomePath(code),
    validation_dir: validationDir,
  };
  if (validationRunDir) {
    paths.validation_run_dir = validationRunDir;
    paths.report_path = path.join(validationRunDir, "report.md");
    paths.surf_comment_draft_path = path.join(validationRunDir, "surf-comment-draft.md");
    paths.comment_preview_path = path.join(validationRunDir, "comment-preview.txt");
  }

  const detail_exists = await pathExists(paths.detail_path);
  const pull_exists = await pathExists(paths.pull_path);
  const plan_exists = await pathExists(paths.plan_path);
  const implementation_log_exists = await pathExists(paths.implementation_log_path);
  const diagnose_context_exists = await pathExists(paths.diagnose_context_path);
  const investigation_exists = await pathExists(paths.investigation_path);
  const diagnose_outcome_exists = await pathExists(paths.diagnose_outcome_path);
  const validation_exists = await pathExists(paths.validation_dir);
  let report_exists = false;
  let surf_comment_draft_exists = false;
  let comment_preview_exists = false;
  if (validationRunDir) {
    report_exists = await pathExists(paths.report_path);
    surf_comment_draft_exists = await pathExists(paths.surf_comment_draft_path);
    comment_preview_exists = await pathExists(paths.comment_preview_path);
  }

  return {
    schema_version: 1,
    ok: true,
    ticket_dir: vault.ticketDir(code),
    latest_validation_run: latestRun,
    ...paths,
    detail_exists,
    pull_exists,
    plan_exists,
    implementation_log_exists,
    diagnose_context_exists,
    investigation_exists,
    diagnose_outcome_exists,
    validation_exists,
    report_exists,
    surf_comment_draft_exists,
    comment_preview_exists,
  };
}

export function formatPathsError(error, { json = false, path: filePath } = {}) {
  const message = error?.message ?? String(error);
  if (json) {
    return {
      ok: false,
      error: message,
      ...(filePath ? { path: filePath } : {}),
    };
  }
  return message;
}