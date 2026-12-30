const HARNESS = {
  pull: "bluesurf-ticket (pull only — then stop)",
  ask_diagnose:
    "bluesurf-ticket — harness: start diagnose lane? write diagnose-outcome.json; then diagnose or grill/implement",
  diagnose:
    "bluesurf-ticket — diagnose-context + diagnosing-bugs + investigation.md; then harness grill vs implement",
  plan: "grill-with-docs or plan in workstore per bluesurf guide plan",
  implement: "implement + tdd; then code-review",
  acceptance: "functional-test (same turn after implement on ticket workflow)",
  deliver: "functional-test deliver gates: push, PR, optional comment --yes",
  done_or_handoff: "bluesurf ticket <CODE> done when all checks pass",
};

const CLI = {
  pull: "bluesurf ticket <CODE> pull",
  ask_diagnose: "bluesurf ticket <CODE> status --json; write diagnose-outcome.json after harness",
  diagnose: "bluesurf guide diagnose-context | investigation; ticket <CODE> paths --json",
  plan: "bluesurf ticket <CODE> read detail; write plan.md",
  implement: "bluesurf ticket <CODE> check implement",
  acceptance: "bluesurf ticket <CODE> check acceptance",
  deliver: "bluesurf ticket <CODE> check deliver",
  done_or_handoff: "bluesurf ticket <CODE> done",
};

export function buildHandoffHints(nextAction, code) {
  const c = code ?? "<CODE>";
  return {
    next_action: nextAction,
    harness_skill: HARNESS[nextAction] ?? null,
    suggested_cli: (CLI[nextAction] ?? "").replaceAll("<CODE>", c),
  };
}