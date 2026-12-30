import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  diagnoseLaneImplementRequirements,
  diagnoseLaneNextAction,
  isDiagnoseLanePullManifest,
} from "../src/diagnose-lane-check.js";

describe("diagnose lane check", () => {
  it("detects diagnose_lane on pull manifest", () => {
    assert.equal(isDiagnoseLanePullManifest({ diagnose_lane: true }), true);
    assert.equal(isDiagnoseLanePullManifest({ diagnose_lane: false }), false);
  });

  it("requires outcome and artifacts when lane accepted", () => {
    const req = diagnoseLaneImplementRequirements({
      diagnoseLane: true,
      outcome: null,
      hasContext: false,
      hasInvestigation: false,
    });
    assert.equal(req.issues.length, 1);
    assert.match(req.issues[0], /diagnose-outcome/);
  });

  it("requires context and investigation when not declined", () => {
    const req = diagnoseLaneImplementRequirements({
      diagnoseLane: true,
      outcome: { schema_version: 1, declined: false },
      hasContext: false,
      hasInvestigation: false,
    });
    assert.deepEqual(req.issues, ["missing diagnose-context.md", "missing investigation.md"]);
  });

  it("skips diagnose artifacts when declined", () => {
    const req = diagnoseLaneImplementRequirements({
      diagnoseLane: true,
      outcome: { schema_version: 1, declined: true },
      hasContext: false,
      hasInvestigation: false,
    });
    assert.deepEqual(req.issues, []);
  });

  it("routes status next_action through the ladder", () => {
    const base = { diagnoseLane: true, hasPlan: false };
    assert.equal(diagnoseLaneNextAction({ ...base, outcome: null, hasContext: false, hasInvestigation: false }), "ask_diagnose");
    assert.equal(
      diagnoseLaneNextAction({
        ...base,
        outcome: { declined: true },
        hasContext: false,
        hasInvestigation: false,
      }),
      "plan",
    );
    assert.equal(
      diagnoseLaneNextAction({
        ...base,
        outcome: { declined: false },
        hasContext: true,
        hasInvestigation: false,
      }),
      "diagnose",
    );
    assert.equal(
      diagnoseLaneNextAction({
        ...base,
        outcome: { declined: false },
        hasContext: true,
        hasInvestigation: true,
      }),
      "plan",
    );
  });
});