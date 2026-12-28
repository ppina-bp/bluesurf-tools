import { guideCommand } from "./guide.js";

export async function agentsPhaseCommand(argv) {
  const phaseId = argv.find((a) => a !== "phase" && !a.startsWith("-"));
  const rest = phaseId ? [phaseId] : [];
  return guideCommand(rest, { deprecatedFrom: "bluesurf agents phase <id>" });
}