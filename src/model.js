import { formatDescription } from "./description-format.js";
import { DEFAULT_DIAGNOSE_TYPES, shouldIncludeDiagnoseComments } from "./ticket-diagnose.js";

export function parseTicketKey(code) {
  const match = /^([A-Z]+)-\d+$/.exec(code);
  if (!match) {
    throw new Error(`Invalid ticket key: ${code}`);
  }
  return { projectCode: match[1], code };
}

export function ticketMatchesProject(code, projectCode) {
  const { projectCode: prefix } = parseTicketKey(code);
  return prefix.toUpperCase() === String(projectCode ?? "").trim().toUpperCase();
}

/** User-facing message when the ticket prefix does not match the resolved Surf project. */
export function ticketProjectMismatchMessage(code, projectCode) {
  if (ticketMatchesProject(code, projectCode)) return null;
  return `Ticket ${code} does not match Surf project ${projectCode} from .surf/project.toml.`;
}

export function flattenKanbanWorkItems(kanban) {
  const items = [];
  for (const board of kanban ?? []) {
    for (const status of board.statuses ?? []) {
      for (const item of status.workItems ?? []) {
        items.push({
          ...item,
          statusName: item.statusName ?? status.name,
        });
      }
    }
  }
  return items;
}

export function modalCurrentSprintId(items) {
  const counts = new Map();
  for (const item of items) {
    const id = item.currentSprintId;
    if (!id) continue;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  let winner = null;
  let max = 0;
  for (const [id, count] of counts) {
    if (count > max) {
      winner = id;
      max = count;
    }
  }
  return winner;
}

export function sprintNumber(name) {
  const match = /(\d+)/.exec(String(name ?? ""));
  return match ? Number(match[1]) : null;
}

export function latestSprintNumber(items) {
  let max = -Infinity;
  for (const item of items) {
    const number = sprintNumber(item.currentSprintName);
    if (number === null) continue;
    if (number > max) max = number;
  }
  return max === -Infinity ? null : max;
}

export function filterItemsBySprintNumber(items, targetSprintNumber) {
  if (targetSprintNumber === null || targetSprintNumber === undefined) return [];
  return items.filter((item) => sprintNumber(item.currentSprintName) === targetSprintNumber);
}

export function listMySprintWorkItems(kanban, targetSprintNumber) {
  return filterItemsBySprintNumber(flattenKanbanWorkItems(kanban), targetSprintNumber);
}

export function listMyCurrentSprintWorkItemsFromItems(items) {
  return filterItemsBySprintNumber(items, latestSprintNumber(items));
}

export function resolveSprintReviewNumber(items, override) {
  if (override !== undefined && override !== null && !Number.isNaN(override)) {
    return Number(override);
  }
  const current = latestSprintNumber(items);
  if (current === null) return null;
  return current - 1;
}

// Surf has no "current sprint" endpoint. Old sprints keep their cards, so the
// most common sprint is often a past one; prefer the highest-numbered sprint.
export function latestCurrentSprintId(items) {
  let winner = null;
  let max = -Infinity;
  for (const item of items) {
    const number = sprintNumber(item.currentSprintName);
    if (!item.currentSprintId || number === null) continue;
    if (number > max) {
      winner = item.currentSprintId;
      max = number;
    }
  }
  return winner ?? modalCurrentSprintId(items);
}

// "Current" sprint = highest sprint number on assigned cards (see latestSprintNumber).
// Match by sprint name, not currentSprintId — Surf cards can share a sprint label but
// carry stale or missing ids (common on newly rolled sprints).
export function listMyCurrentSprintWorkItems(kanban) {
  return listMyCurrentSprintWorkItemsFromItems(flattenKanbanWorkItems(kanban));
}

const PRIORITY_NAME_RANK = {
  critical: 6,
  highest: 5,
  high: 4,
  medium: 3,
  low: 2,
  lowest: 1,
};

/** Display order for `by_type` groups in sprint mine JSON (unknown types last, then A–Z). */
const WORK_ITEM_TYPE_ORDER = ["bug", "issue", "task", "user story"];

export function typeRankFromDisplayName(name) {
  const normalized = String(name ?? "").toLowerCase().trim();
  const idx = WORK_ITEM_TYPE_ORDER.findIndex(
    (label) => normalized === label || normalized.startsWith(`${label} `),
  );
  return idx === -1 ? WORK_ITEM_TYPE_ORDER.length : idx;
}

export function priorityRankFromName(name) {
  return PRIORITY_NAME_RANK[String(name ?? "").toLowerCase().trim()] ?? 0;
}

export function sortByPriority(items) {
  return [...items].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
}

export function sortSprintRowsByPriority(rows) {
  return [...rows].sort((a, b) => {
    const byPriority = priorityRankFromName(b.priority) - priorityRankFromName(a.priority);
    if (byPriority !== 0) return byPriority;
    return String(a.code).localeCompare(String(b.code));
  });
}

export function groupSprintRowsByType(rows) {
  const groups = new Map();
  for (const row of sortSprintRowsByPriority(rows)) {
    const type = String(row.type ?? "").trim() || "Unknown";
    if (!groups.has(type)) groups.set(type, []);
    groups.get(type).push(row);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => {
      const byType = typeRankFromDisplayName(a) - typeRankFromDisplayName(b);
      if (byType !== 0) return byType;
      return a.localeCompare(b);
    })
    .map(([type, items]) => ({ type, items }));
}

export function sprintMineJsonPayload({ projectCode, rows }) {
  const sprint = rows[0]?.sprint ?? "";
  const sorted = sortSprintRowsByPriority(rows);
  return {
    schema_version: 2,
    project_code: projectCode,
    sprint: sprint || null,
    sprint_number: sprintNumber(sprint),
    by_type: groupSprintRowsByType(sorted),
  };
}

export function sortWorkItems(items, mode = "priority") {
  const copy = [...items];
  if (mode === "code") {
    return copy.sort((a, b) => String(a.code).localeCompare(String(b.code)));
  }
  if (mode === "status") {
    return copy.sort((a, b) =>
      String(a.statusName ?? "").localeCompare(String(b.statusName ?? "")),
    );
  }
  return sortByPriority(copy);
}

function isPendingSprintStatus(status) {
  const value = String(status ?? "").toLowerCase();
  const analysis = value.includes("analysis");
  const dev = value.includes("dev");
  const inProgress = value.includes("in progress");
  const done = value.includes("done");
  const blocked = value.includes("blocked");
  return blocked || (dev && inProgress) || (analysis && inProgress) || (analysis && done);
}

export function groupSprintRows(rows) {
  const pending = [];
  const done = [];
  for (const row of rows) {
    if (isPendingSprintStatus(row.status ?? row.statusName)) pending.push(row);
    else done.push(row);
  }
  return { pending, done };
}

export function toAttachment(file) {
  const workItemId = file.workItemId;
  const id = file.id;
  return {
    id,
    workItemId,
    name: file.name ?? "",
    isImage: Boolean(file.isImage),
    filePath: `/api/workItem/${workItemId}/file/${id}`,
    fileNamePath: `/api/workItem/${workItemId}/fileName/${id}`,
    imagePath: file.isImage ? `/api/workItem/${workItemId}/image/${id}` : null,
  };
}

export function toSprintRow(item) {
  return {
    code: item.code,
    title: item.name,
    estimatedHours: item.estimatedEffort ?? 0,
    effortHours: item.totalExecuted ?? 0,
    type: item.typeDisplayName ?? "",
    tags: (item.tags ?? []).map((tag) => tag.tagName).filter(Boolean),
    priority: item.priorityName ?? "",
    status: item.statusName ?? "",
    sprint: item.currentSprintName ?? "",
  };
}

function tableCell(value) {
  return String(value ?? "").replaceAll("|", "\\|");
}

function sprintTable(rows, ticketsDir) {
  const lines = [
    "| Ticket | Title | Estimate | Effort | Type | Status | Priority | Tags |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ];
  for (const row of rows) {
    const ticket = `[[${ticketsDir}/${row.code}/detail|${row.code}]]`;
    const tags = row.tags?.length ? row.tags.join(", ") : "—";
    lines.push(
      `| ${tableCell(ticket)} | ${tableCell(row.title)} | ${row.estimatedHours}h | ${row.effortHours ?? 0}h | ${tableCell(row.type)} | ${tableCell(row.status)} | ${tableCell(row.priority)} | ${tableCell(tags)} |`,
    );
  }
  return lines;
}

export function toSprintNote(rows, { ticketsDir = "Proyect/Tickets", review = false } = {}) {
  const sprint = rows[0]?.sprint || "Current sprint";
  const { pending, done } = groupSprintRows(rows);
  const heading = review ? `# ${sprint} Review` : `# ${sprint}`;
  return [
    heading,
    "",
    "## Pending Tickets",
    "",
    ...sprintTable(pending, ticketsDir),
    "",
    "## Done Tickets",
    "",
    ...sprintTable(done, ticketsDir),
    "",
  ].join("\n");
}

function commentBody(entry) {
  const text = entry.comment ?? "";
  const images = (entry.files ?? []).filter((file) => file.isImage).length;
  const imageNote = images === 0 ? "" : images === 1 ? "Image attached." : `${images} images attached.`;
  if (text && imageNote) return `${text}\n\n${imageNote}`;
  return text || imageNote;
}

function commentBlocks(comments) {
  return (comments ?? [])
    .filter((entry) => entry && !entry.deleted)
    .map((entry) => `**${entry.createdByFullName ?? ""}**\n\n${commentBody(entry)}`);
}

export function toTicketNote(
  item,
  {
    descriptionFormat = "html",
    bugsDetectedTag = "Bugs Detected",
    diagnoseTypes = DEFAULT_DIAGNOSE_TYPES,
  } = {},
) {
  const tags = (item.tags ?? []).map((tag) => tag.tagName).filter(Boolean);
  const attachments = (item.files ?? []).map((file) => file.name).filter(Boolean);
  const estimate = item.estimatedEffort ?? 0;
  const body = formatDescription(item.description ?? "", descriptionFormat);
  const lines = [
    `# ${item.code} — ${item.name}`,
    "",
    `**Priority:** ${item.priorityName ?? ""}`,
    `**Type:** ${item.typeDisplayName ?? ""}`,
    `**Status:** ${item.statusName ?? ""}`,
    `**Sprint:** ${item.currentSprintName ?? ""}`,
    `**Estimate:** ${estimate}h`,
    `**Tags:** ${tags.join(", ") || "—"}`,
    `**Attachments:** ${attachments.join(", ") || "—"}`,
    "",
    "## Description",
    "",
    body,
    "",
  ];
  if (shouldIncludeDiagnoseComments(item, { bugsDetectedTag, diagnoseTypes })) {
    const comments = commentBlocks(item.comments);
    lines.push("## Comments", "", comments.length ? comments.join("\n\n") : "_No comments on ticket._", "");
  }
  return lines.join("\n");
}

function normalizeStatus(name) {
  return String(name ?? "")
    .toLowerCase()
    .replace(/[()]/g, " ")
    .replace(/\bdev\b/g, "development")
    .replace(/\s+/g, " ")
    .trim();
}

// Each work item type has its own board with its own status ids, so resolve
// the name on the board for that type. Accepts loose names ("dev done").
export function findBoardStatus(boards, type, query) {
  const board = (boards ?? []).find((candidate) => candidate.type === type);
  if (!board) throw new Error(`No board for work item type ${type}`);
  const statuses = board.statuses ?? [];
  const wanted = normalizeStatus(query);
  const exact = statuses.filter((status) => normalizeStatus(status.name) === wanted);
  if (exact.length === 1) return exact[0];
  const words = wanted.split(" ");
  const partial = statuses.filter((status) => {
    const parts = normalizeStatus(status.name).split(" ");
    return words.every((word) => parts.some((part) => part.startsWith(word)));
  });
  if (partial.length === 1) return partial[0];
  const names = (list) => list.map((status) => status.name.trim()).join(", ");
  throw new Error(
    partial.length
      ? `"${query}" matches ${names(partial)}. Be more specific.`
      : `No status "${query}". Options: ${names(statuses)}`,
  );
}

export function isDoneStatus(status) {
  return String(status ?? "").toLowerCase().includes("done");
}

export function toMyTicketRow(item) {
  return {
    code: item.code,
    title: item.name,
    status: item.statusName ?? "",
    priority: item.priorityName ?? "",
    estimatedHours: item.estimatedEffort ?? 0,
    type: item.typeDisplayName ?? "",
    tags: (item.tags ?? []).map((tag) => tag.tagName).filter(Boolean),
    sprint: item.currentSprintName ?? "",
  };
}

// Groups my work items by sprint: newest sprint first (by the number in its
// name), no sprint last, priority order inside each. Hides DONE unless `all`.
export function groupMyTickets(items, { all = false } = {}) {
  const groups = new Map();
  for (const item of items) {
    if (!all && isDoneStatus(item.statusName)) continue;
    const key = item.currentSprintName || "";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  const rank = (name) => {
    if (!name) return -1;
    const match = /(\d+)/.exec(name);
    return match ? Number(match[1]) : 0;
  };
  return [...groups.entries()]
    .sort(([a], [b]) => rank(b) - rank(a))
    .map(([sprint, list]) => ({
      sprint: sprint || "No sprint",
      items: sortByPriority(list).map(toMyTicketRow),
    }));
}

export function formatMyTickets(groups) {
  const lines = [];
  for (const { sprint, items } of groups) {
    lines.push(`${sprint} (${items.length})`);
    for (const row of items) {
      lines.push(`  ${row.code}  ${row.status}  ${row.priority}  ${row.estimatedHours}h  ${row.title}`);
    }
  }
  return lines.join("\n");
}
