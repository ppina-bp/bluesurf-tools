export const BLUESURF_PROJECT_SETUP_SKILL = "bluesurf-project-setup";

export const PROJECT_SETUP_DOCTOR_HINT = `Next: run the ${BLUESURF_PROJECT_SETUP_SKILL} agent skill in this repo to fill AGENTS.md, then bluesurf repo doctor --cwd <repo> --json.`;

export const PROJECT_SETUP_INIT_HINT = `Next: run the ${BLUESURF_PROJECT_SETUP_SKILL} agent skill here to replace AGENTS.md FILL values, then bluesurf repo doctor --cwd <repo> --json.`;

/** Suggest project setup when AGENTS.md audit reported issues or warnings. */
export function appendProjectSetupHint(warnings, audit) {
  const lines = [...(audit?.issues ?? []), ...(audit?.warnings ?? [])];
  if (lines.length === 0) return warnings;
  if (warnings.includes(PROJECT_SETUP_DOCTOR_HINT)) return warnings;
  return [...warnings, PROJECT_SETUP_DOCTOR_HINT];
}