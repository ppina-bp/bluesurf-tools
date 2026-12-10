/**
 * Resolve the active Surf project code for a command invocation.
 * Precedence: explicit CLI override → project.toml → BLUESURF_PROJECT env.
 */
export function resolveActiveProjectCode({
  projectRoot,
  projectDoc,
  projectCodeOverride = undefined,
  envProject = process.env.BLUESURF_PROJECT,
} = {}) {
  const fromFlag = typeof projectCodeOverride === "string" ? projectCodeOverride.trim() : "";
  if (fromFlag) return fromFlag;

  if (projectRoot) {
    if (!projectDoc) {
      throw new Error(
        "No .surf/project.toml in this repository. Run bluesurf init in the git root (or pass --cwd <path>).",
      );
    }
    const fromDoc = projectDoc.project_code;
    if (typeof fromDoc === "string" && fromDoc.trim()) return fromDoc.trim();
    throw new Error(
      '.surf/project.toml must set project_code (e.g. project_code = "PRY"). Run bluesurf init or edit the file.',
    );
  }

  const fromEnv = typeof envProject === "string" ? envProject.trim() : "";
  if (fromEnv) return fromEnv;

  throw new Error(
    "No Surf project in context. Run from an initialized implementation repo or pass --project <CODE> (or set BLUESURF_PROJECT).",
  );
}