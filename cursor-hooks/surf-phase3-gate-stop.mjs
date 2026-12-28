#!/usr/bin/env node
/**
 * Cursor subagentStop: after surf-phase3-gate, nudge parent if not PASS.
 * User hooks: paths relative to ~/.cursor/
 */
import { readFileSync } from "node:fs";

const input = readFileSync(0, "utf8");
let payload;
try {
  payload = JSON.parse(input);
} catch {
  process.exit(0);
}

const text = [
  payload.result,
  payload.output,
  payload.agent_message,
  payload.completion,
  JSON.stringify(payload),
]
  .filter(Boolean)
  .join("\n");

if (/## Phase 3 gate — PASS/.test(text) && !/## Phase 3 gate — FAIL/.test(text)) {
  process.exit(0);
}

const followup = {
  followup_message:
    "surf-phase3-gate did not report PASS. Fix blockers, re-run surf-phase3-gate, append to implementation-log.md, then continue to functional-test. Do not claim Phase 3 complete.",
};
console.log(JSON.stringify(followup));
process.exit(0);