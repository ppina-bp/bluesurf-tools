export const DEFAULT_DIAGNOSE_TYPES = ["Bug", "Issue"];

export function diagnoseTypesFromConfig(config) {
  const types = config?.ticket?.diagnose_types;
  if (Array.isArray(types) && types.length > 0) return types;
  return DEFAULT_DIAGNOSE_TYPES;
}

export function workItemTagNames(item) {
  return (item?.tags ?? []).map((tag) => tag.tagName).filter(Boolean);
}

export function isBugsDetected(item, bugsDetectedTag) {
  return workItemTagNames(item).includes(bugsDetectedTag);
}

export function isDiagnoseWorkItem(item, { bugsDetectedTag, diagnoseTypes = DEFAULT_DIAGNOSE_TYPES } = {}) {
  if (isBugsDetected(item, bugsDetectedTag)) return true;
  const typeName = item?.typeDisplayName ?? "";
  return diagnoseTypes.includes(typeName);
}

/** Why Phase 2 uses the diagnose path (for pull.json). */
export function diagnoseReason(item, { bugsDetectedTag, diagnoseTypes = DEFAULT_DIAGNOSE_TYPES } = {}) {
  if (isBugsDetected(item, bugsDetectedTag)) return "bugs_detected_tag";
  const typeName = item?.typeDisplayName ?? "";
  if (diagnoseTypes.includes(typeName)) return "work_item_type";
  return null;
}

export function shouldIncludeDiagnoseComments(
  item,
  { bugsDetectedTag = "Bugs Detected", diagnoseTypes = DEFAULT_DIAGNOSE_TYPES } = {},
) {
  return isDiagnoseWorkItem(item, { bugsDetectedTag, diagnoseTypes });
}