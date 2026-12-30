import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { collectPullWarnings, computeNextStep, buildPullManifest } from "../src/pull-manifest.js";

describe("collectPullWarnings", () => {
  it("returns no warnings on first pull", () => {
    assert.deepEqual(collectPullWarnings({}), []);
  });

  it("includes plan_stale when plan.md already exists", () => {
    assert.deepEqual(collectPullWarnings({ hadPlanFile: true }), ["plan_stale"]);
  });

  it("merges validation and plan warnings", () => {
    assert.deepEqual(collectPullWarnings({ hadValidationDir: true, hadPlanFile: true }), [
      "validation_dir_present",
      "plan_stale",
    ]);
  });

  it("includes investigation_stale when diagnose artifacts exist on re-pull", () => {
    assert.deepEqual(collectPullWarnings({ hadInvestigationFile: true }), ["investigation_stale"]);
    assert.deepEqual(collectPullWarnings({ hadDiagnoseContextFile: true }), ["investigation_stale"]);
  });
});

describe("pull manifest", () => {
  const item = {
    id: "uuid-1",
    statusName: "Dev done",
    currentSprintName: "Sprint 9",
    tags: [{ tagName: "Bugs Detected" }],
  };

  it("routes bugs detected to diagnose even when after_pull is implement", () => {
    assert.equal(
      computeNextStep({ item, bugsDetectedTag: "Bugs Detected", afterPull: "implement" }),
      "ask_diagnose",
    );
  });

  it("routes Bug and Issue types to diagnose when tags are absent", () => {
    const bug = { ...item, tags: [], typeDisplayName: "Bug" };
    const issue = { ...item, tags: [], typeDisplayName: "Issue" };
    assert.equal(
      computeNextStep({ item: bug, bugsDetectedTag: "Bugs Detected", afterPull: "ask" }),
      "ask_diagnose",
    );
    assert.equal(
      computeNextStep({ item: issue, bugsDetectedTag: "Bugs Detected", afterPull: "grill" }),
      "ask_diagnose",
    );
  });

  it("routes after_pull when not on diagnose lane", () => {
    const clean = { ...item, tags: [], typeDisplayName: "User Story" };
    assert.equal(computeNextStep({ item: clean, bugsDetectedTag: "Bugs Detected", afterPull: "grill" }), "grill");
    assert.equal(
      computeNextStep({ item: clean, bugsDetectedTag: "Bugs Detected", afterPull: "implement" }),
      "implement",
    );
    assert.equal(computeNextStep({ item: clean, bugsDetectedTag: "Bugs Detected", afterPull: "ask" }), "ask_user");
  });

  it("builds a versioned manifest with routing and warnings", () => {
    const manifest = buildPullManifest({
      code: "PRY-1",
      projectCode: "PRY",
      item,
      notePath: "/ws/Tickets/PRY-1/detail.md",
      manifestPath: "/ws/Tickets/PRY-1/pull.json",
      attachmentEntries: [{ path: "/ws/Tickets/PRY-1/attachments/a.png", name: "a.png" }],
      config: { ticket: { after_pull: "implement", bugs_detected_tag: "Bugs Detected", description: "html" } },
      warnings: ["validation_dir_present"],
    });
    assert.equal(manifest.schema_version, 1);
    assert.equal(manifest.next_step, "ask_diagnose");
    assert.equal(manifest.diagnose_lane, true);
    assert.equal(manifest.diagnose_reason, "bugs_detected_tag");
    assert.equal(manifest.warnings[0], "validation_dir_present");
    assert.equal(manifest.plan_stale, false);
    assert.equal(manifest.work_item_id, "uuid-1");
  });

  it("sets plan_stale when plan_stale is in warnings", () => {
    const manifest = buildPullManifest({
      code: "PRY-2",
      projectCode: "PRY",
      item: { id: "uuid-2", tags: [] },
      notePath: "/ws/Tickets/PRY-2/detail.md",
      manifestPath: "/ws/Tickets/PRY-2/pull.json",
      attachmentEntries: [],
      config: { ticket: { after_pull: "ask" } },
      warnings: ["plan_stale"],
    });
    assert.equal(manifest.plan_stale, true);
    assert.deepEqual(manifest.warnings, ["plan_stale"]);
  });
});