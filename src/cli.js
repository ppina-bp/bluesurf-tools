import { readFile } from "node:fs/promises";
import { packageRoot } from "./paths.js";
import { setupCommand } from "./commands/setup.js";
import { loginCommand } from "./commands/login.js";
import { configGetCommand } from "./commands/config-get.js";
import { mcpCommand } from "./commands/mcp.js";
import { dailyReportCommand } from "./commands/daily-report.js";
import { runUpgrade } from "./upgrade.js";
import { guideCommand } from "./commands/guide.js";
import { repoCommand } from "./commands/repo.js";
import { ticketRouterCommand } from "./commands/ticket-router.js";
import { sprintRouterCommand } from "./commands/sprint-router.js";
import { printRootHelp } from "./cli-help.js";
import { prGatesCommand } from "./commands/pr-gates.js";

export async function main(argv) {
  const args = argv.slice(2);
  if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
    printRootHelp();
    return 0;
  }
  if (args[0] === "--version" || args[0] === "-V") {
    const pkg = JSON.parse(await readFile(`${packageRoot()}/package.json`, "utf8"));
    console.log(pkg.version ?? "0.0.0");
    return 0;
  }

  const [command, ...rest] = args;

  try {
    if (command === "setup") return await setupCommand(rest);
    if (command === "login") return await loginCommand();
    if (command === "upgrade") {
      const withMatt = rest.includes("--with-matt");
      const { notes } = await runUpgrade({ withMatt });
      for (const line of notes) console.log(line);
      return 0;
    }
    if (command === "config" && rest[0] === "get") return await configGetCommand(rest.slice(1));
    if (command === "mcp") return await mcpCommand();
    if (command === "guide") return await guideCommand(rest);
    if (command === "repo") return await repoCommand(rest);
    if (command === "ticket") return await ticketRouterCommand(rest);
    if (command === "sprint") return await sprintRouterCommand(rest.length === 0 ? ["current", "note"] : rest);
    if (command === "daily-report") return await dailyReportCommand(rest);
    if (command === "pr-gates") return await prGatesCommand(rest);

    console.error(`Unknown command: ${command}`);
    printRootHelp();
    return 1;
  } catch (error) {
    console.error(error.message ?? error);
    return 1;
  }
}