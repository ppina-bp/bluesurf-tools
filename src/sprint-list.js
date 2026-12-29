import { sprintNumber } from "./model.js";

/**
 * Unique sprints from my-work-item kanban rows (newest number first).
 */
export function listSprintsFromWorkItems(items) {
  const byNumber = new Map();
  for (const item of items ?? []) {
    const name = item.currentSprintName?.trim();
    if (!name) continue;
    const number = sprintNumber(name);
    if (number == null) continue;
    if (!byNumber.has(number)) {
      byNumber.set(number, {
        number,
        name,
        sprint_id: item.currentSprintId ?? null,
      });
    }
  }
  return [...byNumber.values()].sort((a, b) => b.number - a.number);
}