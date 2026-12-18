/**
 * Resolve the active Surf project code for a command invocation.
 * Precedence: explicit CLI override → project.toml → BLUESURF_PROJECT env.
 * Inside a git worktree, only project.toml at the git root applies.
 */
export function resolveActiveProjectCode({
  projectRoot,
  projectDoc,
  projectCodeOverride = undefined,
  envProject = process.env.BLUESURF_PROJECT,
  inGitWorktree = false,
} = {}) {
  const fromFlag = typeof projectCodeOverride === "string" ? projectCodeOverride.trim() : "";
  if (inGitWorktree && fromFlag) {
    throw new Error(
      "Cannot use --project inside a git repository. Set project_code in .surf/project.toml at the repo root.",
    );
  }
  const fromEnv = typeof envProject === "string" ? envProject.trim() : "";
  if (inGitWorktree && fromEnv) {
    throw new Error(
      "Cannot use BLUESURF_PROJECT inside a git repository. Set project_code in .surf/project.toml at the repo root.",
    );
  }
  if (inGitWorktree && !projectRoot) {
    throw new Error(
      "No .surf/project.toml at the git repository root. Run bluesurf init in the repo root (or pass --cwd <path>).",
    );
  }
  if (fromFlag) return fromFlag.toUpperCase();

  if (projectRoot) {
    if (!projectDoc) {
      throw new Error(
        "No .surf/project.toml in this repository. Run bluesurf init in the git root (or pass --cwd <path>).",
      );
    }
    const fromDoc = projectDoc.project_code;
    if (typeof fromDoc === "string" && fromDoc.trim()) return fromDoc.trim().toUpperCase();
    throw new Error(
      '.surf/project.toml must set project_code (e.g. project_code = "PRY"). Run bluesurf init or edit the file.',
    );
  }

  if (fromEnv) return fromEnv.toUpperCase();

  throw new Error(
    "No Surf project in context. Run from an initialized implementation repo or pass --project <CODE> (or set BLUESURF_PROJECT).",
  );
}