import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { matchProjectTag, planTagChanges } from "../src/tag-plan.js";

const catalog = [
  { id: "t1", name: "Loader" },
  { id: "t2", name: "Bugs Detected" },
];

describe("matchProjectTag", () => {
  it("matches case-insensitively", () => {
    assert.equal(matchProjectTag(catalog, "loader").id, "t1");
  });

  it("lists options when unknown", () => {
    assert.throws(() => matchProjectTag(catalog, "Missing"), /Options:.*Loader/);
  });
});

describe("planTagChanges", () => {
  it("plans adds and removes and skips no-ops", () => {
    const plan = planTagChanges({
      code: "RLD-1",
      projectCode: "RLD",
      workItemId: "wi-1",
      projectId: "proj-1",
      projectTags: catalog,
      currentTags: [{ tagId: "t1" }],
      addQueries: ["Loader", "Bugs Detected"],
      removeQueries: ["Bugs Detected"],
    });
    assert.equal(plan.adds.length, 1);
    assert.equal(plan.adds[0].name, "Bugs Detected");
    assert.equal(plan.removes.length, 0);
    assert.equal(plan.skipped.length, 2);
    assert.ok(plan.skipped.some((s) => s.action === "remove" && s.reason === "not on ticket"));
    assert.equal(plan.unchanged, false);
  });

  it("is unchanged when every operation is skipped", () => {
    const plan = planTagChanges({
      code: "RLD-1",
      projectCode: "RLD",
      workItemId: "wi-1",
      projectId: "proj-1",
      projectTags: catalog,
      currentTags: [{ tagId: "t1" }],
      addQueries: ["loader"],
      removeQueries: [],
    });
    assert.equal(plan.unchanged, true);
  });
});