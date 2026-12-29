import os from "node:os";
import { readFile } from "node:fs/promises";
import { packageRoot, globalConfigPath, pathExists } from "./paths.js";
import { loadMergedConfig } from "./config/load.js";
import { installRules, linkBlueSurfSkills, linkCursorAgents, HARNESS_ORDER } from "./setup.js";
import { installUserCursorHooks } from "./cursor-hooks.js";
import { installMcpForHarnesses } from "./mcp/install.js";
import { readTomlFile } from "./config/toml.js";

export async function runUpgrade({ home = os.homedir(), withMatt = false } = {}) {
  const notes = [];
  const pkg = JSON.parse(await readFile(`${packageRoot()}/package.json`, "utf8"));
  notes.push(`Package version: ${pkg.version ?? "0.0.0"}`);

  let harnesses = [...HARNESS_ORDER];
  if (await pathExists(globalConfigPath(home))) {
    const global = await readTomlFile(globalConfigPath(home));
    if (global.harnesses?.enabled?.length) harnesses = global.harnesses.enabled;
  }

  const { config } = await loadMergedConfig({ home });
  const skillsRoot = config.skills?.source?.trim() || packageRoot();
  await linkBlueSurfSkills({ repoRoot: skillsRoot, home, harnesses });
  const cursorAgents = await linkCursorAgents({ repoRoot: skillsRoot, home, harnesses });
  notes.push(`Refreshed skill symlinks from ${skillsRoot}`);
  if (cursorAgents.length) notes.push(`Refreshed Cursor agents: ${cursorAgents.join(", ")}`);
  if (harnesses.includes("cursor")) {
    const hooks = await installUserCursorHooks(home);
    notes.push(`Refreshed Cursor Phase 3 hooks: ${hooks.join(", ")}`);
  }
  const mcpPaths = await installMcpForHarnesses({ home, harnesses });
  for (const filePath of mcpPaths) {
    notes.push(`Refreshed MCP config: ${filePath}`);
  }
  const ruleWarnings = [];
  await installRules({ repoRoot: skillsRoot, home, harnesses, warnings: ruleWarnings });
  notes.push(`Refreshed global rules from ${skillsRoot}`);
  for (const warning of ruleWarnings) {
    notes.push(warning);
  }
  if (withMatt) notes.push("Re-run bluesurf setup with Matt Pocock enabled to refresh Matt skills.");

  return { notes };
}