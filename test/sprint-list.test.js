import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { listSprintsFromWorkItems } from "../src/sprint-list.js";

describe("listSprintsFromWorkItems", () => {
  it("returns unique sprints newest first", () => {
    const items = [
      { currentSprintName: "Sprint 3", currentSprintId: "a" },
      { currentSprintName: "Sprint 7", currentSprintId: "b" },
      { currentSprintName: "Sprint 7", currentSprintId: "b" },
    ];
    const rows = listSprintsFromWorkItems(items);
    assert.deepEqual(
      rows.map((r) => r.number),
      [7, 3],
    );
  });
});