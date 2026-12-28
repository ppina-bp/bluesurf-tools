import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { resolvePhaseDoc } from "../src/agents-phase-docs.js";
import { packageRoot } from "../src/paths.js";

describe("resolvePhaseDoc", () => {
  const root = packageRoot();

  it("resolves numeric phases", () => {
    const r = resolvePhaseDoc(root, "2");
    assert.ok(r.absPath.endsWith(path.join("docs", "agents", "phase-2-plan.md")));
  });

  it("resolves names and plan-template", () => {
    assert.ok(resolvePhaseDoc(root, "pull").label.includes("phase-1"));
    assert.ok(resolvePhaseDoc(root, "acceptance").label.includes("phase-4"));
    assert.ok(resolvePhaseDoc(root, "plan-template").absPath.endsWith("plan.md.template"));
  });

  it("resolves phase-3-manual via manual alias", () => {
    assert.ok(resolvePhaseDoc(root, "manual").label.includes("phase-3-manual"));
  });

  it("rejects unknown ids", () => {
    assert.throws(() => resolvePhaseDoc(root, "nope"), /Unknown phase id/);
  });
});