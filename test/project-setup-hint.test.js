import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  appendProjectSetupHint,
  PROJECT_SETUP_DOCTOR_HINT,
} from "../src/project-setup-hint.js";

describe("appendProjectSetupHint", () => {
  it("adds hint when audit has issues", () => {
    const next = appendProjectSetupHint([], { issues: ["FILL"], warnings: [] });
    assert.deepEqual(next, [PROJECT_SETUP_DOCTOR_HINT]);
  });

  it("skips when audit is clean", () => {
    assert.deepEqual(appendProjectSetupHint(["x"], { issues: [], warnings: [] }), ["x"]);
  });
});