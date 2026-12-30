import path from "node:path";

const PHASE_FILES = {
  0: "phase-0-ready.md",
  1: "phase-1-pull.md",
  2: "phase-2-plan.md",
  3: "phase-3-implement.md",
  4: "phase-4-functional-test.md",
  5: "phase-5-deliver.md",
};

const ALIASES = new Map([
  ["ready", 0],
  ["pull", 1],
  ["plan", 2],
  ["implement", 3],
  ["functional-test", 4],
  ["functional_test", 4],
  ["acceptance", 4],
  ["test", 4],
  ["deliver", 5],
  ["phase-0", 0],
  ["phase-1", 1],
  ["phase-2", 2],
  ["phase-3", 3],
  ["phase-4", 4],
  ["phase-5", 5],
  ["phase-3-manual", "manual"],
  ["manual", "manual"],
  ["plan-template", "plan-template"],
  ["plan_template", "plan-template"],
  ["diagnose-context", "diagnose-context"],
  ["diagnose_context", "diagnose-context"],
  ["investigation", "investigation"],
  ["phase-2-diagnose", "phase-2-diagnose"],
  ["diagnose-lane-map", "diagnose-lane-map"],
  ["diagnose_lane_map", "diagnose-lane-map"],
]);

export function listPhaseDocIds() {
  return [
    "0",
    "1",
    "2",
    "3",
    "4",
    "5",
    "ready",
    "pull",
    "plan",
    "implement",
    "functional-test",
    "acceptance",
    "deliver",
    "phase-0",
    "phase-5",
    "plan-template",
    "diagnose-context",
    "investigation",
    "phase-2-diagnose",
    "diagnose-lane-map",
    "phase-3-manual",
  ];
}

/**
 * Resolve a phase doc or template to an absolute path under packageRoot.
 * @returns {{ absPath: string, label: string }}
 */
export function resolvePhaseDoc(packageRoot, rawId) {
  const id = String(rawId ?? "").trim();
  if (!id) {
    throw new Error(
      "Usage: bluesurf guide <id>  (ids: ready, pull, plan, implement, acceptance, deliver, plan-template, diagnose-context, investigation, manual, 0-5)",
    );
  }

  if (/^[0-5]$/.test(id)) {
    const n = Number(id);
    const file = PHASE_FILES[n];
    return {
      absPath: path.join(packageRoot, "docs", "agents", file),
      label: file,
    };
  }

  const alias = ALIASES.get(id.toLowerCase());
  if (alias === "plan-template") {
    return {
      absPath: path.join(packageRoot, "templates", "plan.md.template"),
      label: "plan.md.template",
    };
  }
  if (alias === "diagnose-context") {
    return {
      absPath: path.join(packageRoot, "templates", "diagnose-context.md.template"),
      label: "diagnose-context.md.template",
    };
  }
  if (alias === "investigation") {
    return {
      absPath: path.join(packageRoot, "templates", "investigation.md.template"),
      label: "investigation.md.template",
    };
  }
  if (alias === "phase-2-diagnose") {
    return {
      absPath: path.join(packageRoot, "docs", "agents", "phase-2-diagnose.md"),
      label: "phase-2-diagnose.md",
    };
  }
  if (alias === "diagnose-lane-map") {
    return {
      absPath: path.join(packageRoot, "docs", "agents", "diagnose-lane-map.md"),
      label: "diagnose-lane-map.md",
    };
  }
  if (alias === "manual") {
    return {
      absPath: path.join(packageRoot, "docs", "agents", "phase-3-manual.md"),
      label: "phase-3-manual.md",
    };
  }
  if (typeof alias === "number") {
    const file = PHASE_FILES[alias];
    return {
      absPath: path.join(packageRoot, "docs", "agents", file),
      label: file,
    };
  }

  const hint = listPhaseDocIds().join(", ");
  throw new Error(`Unknown phase id "${id}". Valid: ${hint}`);
}