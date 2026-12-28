export const PULL_SCHEMA_VERSION = 1;

export function workItemTagNames(item) {
  return (item?.tags ?? []).map((tag) => tag.tagName).filter(Boolean);
}

export function isBugsDetected(item, bugsDetectedTag) {
  return workItemTagNames(item).includes(bugsDetectedTag);
}

/** Warnings emitted on successful pull (re-pull preserves validation/ and plan.md). */
export function collectPullWarnings({ hadValidationDir = false, hadPlanFile = false } = {}) {
  const warnings = [];
  if (hadValidationDir) warnings.push("validation_dir_present");
  if (hadPlanFile) warnings.push("plan_stale");
  return warnings;
}

/** Agent routing after Phase 1 pull (bugs tag wins over ticket.after_pull). */
export function computeNextStep({ item, bugsDetectedTag, afterPull }) {
  if (isBugsDetected(item, bugsDetectedTag)) return "diagnose";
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
  const bugsDetected = isBugsDetected(item, bugsDetectedTag);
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
    bugs_detected: bugsDetected,
    next_step: computeNextStep({ item, bugsDetectedTag, afterPull }),
    ticket: {
      after_pull: afterPull,
      bugs_detected_tag: bugsDetectedTag,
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