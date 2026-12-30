import { readFile } from "node:fs/promises";
import { pathExists } from "./paths.js";

export const DIAGNOSE_OUTCOME_SCHEMA = 1;

/** @typedef {{ schema_version: number, declined?: boolean }} DiagnoseOutcome */

export function isDiagnoseLanePullManifest(pull) {
  return Boolean(pull?.diagnose_lane);
}

export async function readPullManifestJson(pullPath) {
  try {
    const raw = await readFile(pullPath, "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function readDiagnoseOutcome(outcomePath) {
  if (!(await pathExists(outcomePath))) return null;
  try {
    const raw = await readFile(outcomePath, "utf8");
    const data = JSON.parse(raw);
    if (data?.schema_version !== DIAGNOSE_OUTCOME_SCHEMA) return null;
    return data;
  } catch {
    return null;
  }
}

/**
 * Implement-gate requirements for the diagnose lane.
 * @returns {{ required: boolean, needs_context: boolean, needs_investigation: boolean, issues: string[] }}
 */
export function diagnoseLaneImplementRequirements({ diagnoseLane, outcome, hasContext, hasInvestigation }) {
  const issues = [];
  if (!diagnoseLane) {
    return { required: false, needs_context: false, needs_investigation: false, issues };
  }
  if (!outcome) {
    issues.push("missing diagnose-outcome.json (harness: start diagnose lane or decline)");
    return { required: true, needs_context: true, needs_investigation: true, issues };
  }
  if (outcome.declined) {
    return { required: false, needs_context: false, needs_investigation: false, issues };
  }
  if (!hasContext) issues.push("missing diagnose-context.md");
  if (!hasInvestigation) issues.push("missing investigation.md");
  return {
    required: true,
    needs_context: true,
    needs_investigation: true,
    issues,
  };
}

/**
 * Status routing for diagnose-lane tickets before plan.md exists.
 * @returns {"ask_diagnose"|"diagnose"|"plan"|null}
 */
export function diagnoseLaneNextAction({ diagnoseLane, outcome, hasContext, hasInvestigation, hasPlan }) {
  if (!diagnoseLane || hasPlan) return null;
  if (!outcome) return "ask_diagnose";
  if (outcome.declined) return "plan";
  if (!hasContext || !hasInvestigation) return "diagnose";
  return "plan";
}