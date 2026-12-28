import { stdin as input } from "node:process";
import { userHome } from "../paths.js";
import { initRepo } from "../init-repo.js";
import { createInitAsk, wizardIntro, wizardOutro } from "../wizard-prompts.js";
import { PROJECT_SETUP_INIT_HINT } from "../project-setup-hint.js";

export async function initCommand(argv) {
  wizardIntro("bluesurf repo init");
  let result;
  try {
    result = await initRepo({
      cwd: process.cwd(),
      argv,
      stdinIsTTY: Boolean(input.isTTY),
      ask: input.isTTY ? createInitAsk() : undefined,
      projectCode: "",
      home: userHome(),
    });
  } catch (error) {
    if (error.cancelled) return 1;
    throw error;
  }

  wizardOutro(
    `Initialized ${result.repoRoot}\n  ${result.agentsPath}\n  ${result.projectPath}\n\n${PROJECT_SETUP_INIT_HINT}`,
  );
  return 0;
}
