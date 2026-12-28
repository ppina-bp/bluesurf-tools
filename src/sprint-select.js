const KEYWORDS = new Set(["current", "previous", "all"]);

export function parseSprintSelector(raw) {
  const value = String(raw ?? "current").toLowerCase();
  if (value === "all") return { kind: "all" };
  if (value === "current") return { kind: "current" };
  if (value === "previous") return { kind: "previous" };
  if (/^\d+$/.test(value)) return { kind: "number", number: Number(value) };
  throw new Error(`Invalid sprint selector "${raw}". Use current, previous, all, or a sprint number.`);
}

export function isSprintSelector(token) {
  if (!token || token.startsWith("-")) return false;
  return KEYWORDS.has(token.toLowerCase()) || /^\d+$/.test(token);
}

import { latestSprintNumber } from "./model.js";

export function resolveTargetSprintNumber(selector, items) {
  if (selector.kind === "number") return selector.number;
  if (selector.kind === "current") {
    const n = latestSprintNumber(items);
    return n;
  }
  if (selector.kind === "previous") {
    const n = latestSprintNumber(items);
    return n === null ? null : n - 1;
  }
  return null;
}