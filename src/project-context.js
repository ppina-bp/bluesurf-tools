import path from "node:path";
import { detectGitToplevel } from "./git.js";
import { findProjectRoot, pathExists, projectConfigPath } from "./paths.js";

const MISSING_AT_GIT_ROOT =
  "No .surf/project.toml at the git repository root. Run bluesurf init in the repo root (or pass --cwd <path>).";

/**
 * Where .surf/project.toml applies for this cwd.
 * Inside git: only the git toplevel (not nested project.toml).
 */
export async function resolveProjectContext(cwd, { requireProjectToml = false } = {}) {
  const resolvedCwd = path.resolve(cwd);
  const gitToplevel = await detectGitToplevel(resolvedCwd);
  if (gitToplevel) {
    if (!(await pathExists(projectConfigPath(gitToplevel)))) {
      if (requireProjectToml) throw new Error(MISSING_AT_GIT_ROOT);
      return { projectRoot: null, inGitWorktree: true };
    }
    return { projectRoot: gitToplevel, inGitWorktree: true };
  }
  const projectRoot = await findProjectRoot(resolvedCwd);
  return { projectRoot, inGitWorktree: false };
}

export { MISSING_AT_GIT_ROOT };