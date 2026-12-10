/** @typedef {{ id: string, name: string }} ProjectTag */

export function matchProjectTag(projectTags, query) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    throw new Error("Tag name is empty.");
  }
  const matches = projectTags.filter((tag) => tag.name.toLowerCase() === normalized);
  if (matches.length === 1) {
    return matches[0];
  }
  if (matches.length > 1) {
    throw new Error(`Tag "${query}" is ambiguous. Use the exact project tag name.`);
  }
  const names = projectTags.map((tag) => tag.name).sort((a, b) => a.localeCompare(b));
  const sample = names.slice(0, 12).join(", ");
  const suffix = names.length > 12 ? `, … (${names.length} tags)` : "";
  throw new Error(`No project tag "${query}". Options: ${sample}${suffix}`);
}

/**
 * @param {object} input
 * @param {string} input.code
 * @param {string} input.projectCode
 * @param {string} input.workItemId
 * @param {string} input.projectId
 * @param {ProjectTag[]} input.projectTags
 * @param {{ tagId: string }[]} input.currentTags
 * @param {string[]} input.addQueries
 * @param {string[]} input.removeQueries
 */
export function planTagChanges({
  code,
  projectCode,
  workItemId,
  projectId,
  projectTags,
  currentTags,
  addQueries,
  removeQueries,
}) {
  if (addQueries.length === 0 && removeQueries.length === 0) {
    throw new Error("Specify at least one --add or --remove tag.");
  }

  const onItem = new Set((currentTags ?? []).map((tag) => tag.tagId));
  const adds = [];
  const removes = [];
  const skipped = [];

  for (const query of addQueries) {
    const tag = matchProjectTag(projectTags, query);
    if (onItem.has(tag.id)) {
      skipped.push({ action: "add", name: tag.name, reason: "already on ticket" });
      continue;
    }
    adds.push({ tagId: tag.id, name: tag.name });
  }

  for (const query of removeQueries) {
    const tag = matchProjectTag(projectTags, query);
    if (!onItem.has(tag.id)) {
      skipped.push({ action: "remove", name: tag.name, reason: "not on ticket" });
      continue;
    }
    removes.push({ tagId: tag.id, name: tag.name });
  }

  return {
    code,
    projectCode,
    workItemId,
    projectId,
    adds,
    removes,
    skipped,
    unchanged: adds.length === 0 && removes.length === 0,
  };
}