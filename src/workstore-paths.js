import { access } from "node:fs/promises";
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
function resolveImplementationRepo(ctx) {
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
  const validationDir = vault.validationDir(code);

  const [detailExists, pullExists, planExists, logExists, validationExists] = await Promise.all([
    pathExists(detailPath),
    pathExists(pullPath),
    pathExists(planPath),
    pathExists(implementationLogPath),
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
    validation_dir: validationDir,
    validation_exists: validationExists,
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