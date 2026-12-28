import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkCommitSubjects } from "../src/pr-gates.js";

describe("checkCommitSubjects", () => {
  it("requires (CODE) suffix", () => {
    const issues = checkCommitSubjects(["feat: no ticket"], "PRY");
    assert.equal(issues.length, 1);
  });

  it("accepts Surf-style subjects", () => {
    const issues = checkCommitSubjects(
      ["feat(auth): login (PRY-42)", "fix: edge (PRY-42)"],
      "PRY",
    );
    assert.equal(issues.length, 0);
  });

  it("warns when project code prefix mismatches", () => {
    const issues = checkCommitSubjects(["feat: x (RLD-1)"], "PRY");
    assert.ok(issues.some((l) => /PRY/.test(l)));
  });
});