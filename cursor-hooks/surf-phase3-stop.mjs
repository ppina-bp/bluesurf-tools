#!/usr/bin/env node
/**
 * Cursor stop: if Phase 3 marker exists, ask agent to finish gate before ending turn.
 * Marker: {workspace}/.cursor/bluesurf-phase3-active (see surf-phase3-orchestration skill).
 */
import { accessSync } from "node:fs";
import { join } from "node:path";
import { readFileSync } from "node:fs";

const input = readFileSync(0, "utf8");
let payload;
try {
  payload = JSON.parse(input);
} catch {
  process.exit(0);
}

const roots = payload.workspace_roots ?? payload.project_roots ?? [];
for (const root of roots) {
  if (!root) continue;
  const marker = join(root, ".cursor", "bluesurf-phase3-active");
  try {
    accessSync(marker);
    const ticket = readFileSync(marker, "utf8").trim() || "ticket";
    console.log(
      JSON.stringify({
        followup_message: `Phase 3 still active for ${ticket} (.cursor/bluesurf-phase3-active). Run surf-phase3-gate (PASS), remove the marker, append gate to implementation-log.md, then Phase 4 functional-test — same turn.`,
      }),
    );
    process.exit(0);
  } catch {
    /* no marker */
  }
}

process.exit(0);