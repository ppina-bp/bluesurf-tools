import {
  diagnoseReason,
  diagnoseTypesFromConfig,
  isBugsDetected,
  isDiagnoseWorkItem,
  workItemTagNames,
} from "./ticket-diagnose.js";

export const PULL_SCHEMA_VERSION = 1;

export { isBugsDetected, isDiagnoseWorkItem, workItemTagNames };

/** Warnings emitted on successful pull (re-pull preserves validation/ and plan.md). */
export function collectPullWarnings({
  hadValidationDir = false,
  hadPlanFile = false,
  hadDiagnoseContextFile = false,
  hadInvestigationFile = false,
} = {}) {
  const warnings = [];
  if (hadValidationDir) warnings.push("validation_dir_present");
  if (hadPlanFile) warnings.push("plan_stale");
  if (hadDiagnoseContextFile || hadInvestigationFile) warnings.push("investigation_stale");
  return warnings;
}

/** Agent routing after Phase 1 pull (diagnose lane wins over ticket.after_pull). */
export function computeNextStep({ item, bugsDetectedTag, afterPull, diagnoseTypes }) {
  if (isDiagnoseWorkItem(item, { bugsDetectedTag, diagnoseTypes })) return "ask_diagnose";
  if (afterPull === "grill") return "grill";
  if (afterPull === "implement") return "implement";
  return "ask_user";
}

export function buildPullManifest({
  code,
  projectCode,
  item,
  notePath,
  manifestPath,
  attachmentEntries,
  config,
  warnings = [],
  paths = null,
}) {
  const bugsDetectedTag = config.ticket?.bugs_detected_tag ?? "Bugs Detected";
  const afterPull = config.ticket?.after_pull ?? "ask";
  const diagnoseTypes = diagnoseTypesFromConfig(config);
  const bugsDetected = isBugsDetected(item, bugsDetectedTag);
  const diagnoseLane = isDiagnoseWorkItem(item, { bugsDetectedTag, diagnoseTypes });
  const reason = diagnoseReason(item, { bugsDetectedTag, diagnoseTypes });
  return {
    schema_version: PULL_SCHEMA_VERSION,
    ok: true,
    code,
    project_code: projectCode,
    work_item_id: item.id ?? null,
    status_name: item.statusName ?? "",
    sprint_name: item.currentSprintName ?? "",
    pulled_at: new Date().toISOString(),
    note_path: notePath,
    manifest_path: manifestPath,
    attachments: attachmentEntries,
    tags: workItemTagNames(item),
    work_item_type: item.typeDisplayName ?? "",
    bugs_detected: bugsDetected,
    diagnose_lane: diagnoseLane,
    diagnose_reason: reason,
    next_step: computeNextStep({ item, bugsDetectedTag, afterPull, diagnoseTypes }),
    ticket: {
      after_pull: afterPull,
      bugs_detected_tag: bugsDetectedTag,
      diagnose_types: diagnoseTypes,
      description: config.ticket?.description ?? "html",
    },
    warnings,
    plan_stale: warnings.includes("plan_stale"),
    ...(paths ? { paths } : {}),
  };
}

export function buildPullError(error) {
  return {
    schema_version: PULL_SCHEMA_VERSION,
    ok: false,
    error: error?.message ?? String(error),
  };
}

export function emitPullJson(payload) {
  console.log(JSON.stringify(payload, null, 2));
}