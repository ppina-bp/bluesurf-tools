/**
 * Repo / global phase readiness (phases 0–2) for doctor JSON.
 */
export function buildDoctorPhases({ report, agentsAudit }) {
  const issues = report.issues ?? [];
  const agentsContent = issues.filter((l) => l.startsWith("AGENTS.md:"));
  const envIssues = issues.filter((l) => !l.startsWith("AGENTS.md:"));

  const pullBlockers = envIssues.filter(
    (line) =>
      /project\.toml|project_code|AGENTS\.md missing|workstore|session|not on PATH|config load/i.test(
        line,
      ),
  );

  const planBlockers = [];
  if (agentsAudit) {
    planBlockers.push(...agentsAudit.issues.map((l) => `AGENTS.md: ${l}`));
    for (const w of agentsAudit.warnings) {
      if (/\bFILL\b/.test(w)) planBlockers.push(`AGENTS.md: ${w}`);
    }
  } else {
    planBlockers.push(...agentsContent);
  }

  return {
    ready: {
      ok: envIssues.length === 0,
      issues: envIssues,
    },
    pull_ready: {
      ok: pullBlockers.length === 0 && Boolean(report.workstoreRoot),
      issues: pullBlockers,
    },
    plan_ready: {
      ok: planBlockers.length === 0,
      issues: planBlockers,
    },
  };
}