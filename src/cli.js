import { readFile } from "node:fs/promises";
import { packageRoot } from "./paths.js";
import { setupCommand } from "./commands/setup.js";
import { initCommand } from "./commands/init.js";
import { loginCommand } from "./commands/login.js";
import { ticketCommand } from "./commands/ticket.js";
import { ticketReadCommand } from "./commands/ticket-read.js";
import { agentsPhaseCommand } from "./commands/agents-phase.js";
import { ticketDoneCommand } from "./commands/ticket-done.js";
import { sprintCommand } from "./commands/sprint.js";
import { sprintReviewCommand } from "./commands/sprint-review.js";
import { mineCommand } from "./commands/mine.js";
import { moveCommand } from "./commands/move.js";
import { commentCommand } from "./commands/comment.js";
import { tagCommand } from "./commands/tag.js";
import { dailyReportCommand } from "./commands/daily-report.js";
import { configGetCommand } from "./commands/config-get.js";
import { mcpCommand } from "./commands/mcp.js";
import { doctorCommand } from "./commands/doctor.js";
import { pathsCommand } from "./commands/paths.js";
import { prGatesCommand } from "./commands/pr-gates.js";
import { runUpgrade } from "./upgrade.js";

export async function main(argv) {
  const args = argv.slice(2);
  if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
    printHelp();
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
    if (command === "init") return await initCommand(rest);
    if (command === "login") return await loginCommand();
    if (command === "doctor") return await doctorCommand(rest);
    if (command === "paths") return await pathsCommand(rest);
    if (command === "pr-gates") return await prGatesCommand(rest);
    if (command === "upgrade") {
      const withMatt = rest.includes("--with-matt");
      const { notes } = await runUpgrade({ withMatt });
      for (const line of notes) console.log(line);
      return 0;
    }
    if (command === "config" && rest[0] === "get") return await configGetCommand(rest.slice(1));
    if (command === "mcp") return await mcpCommand();
    if (command === "agents" && rest[0] === "phase") return await agentsPhaseCommand(rest.slice(1));
    if (command === "ticket" && rest[0] === "read") return await ticketReadCommand(rest.slice(1));
    if (command === "ticket") return await ticketCommand(rest);
    if (command === "ticket-done") return await ticketDoneCommand(rest);
    if (command === "sprint") return rest[0] === "review" ? await sprintReviewCommand(rest.slice(1)) : await sprintCommand(rest);
    if (command === "sprint-review") return await sprintReviewCommand(rest);
    if (command === "mine") return await mineCommand(rest);
    if (command === "move") return await moveCommand(rest);
    if (command === "comment") return await commentCommand(rest);
    if (command === "tag") return await tagCommand(rest);
    if (command === "daily-report") return await dailyReportCommand(rest);
    console.error(`Unknown command: ${command}`);
    printHelp();
    return 1;
  } catch (error) {
    console.error(error.message ?? error);
    return 1;
  }
}

function printHelp() {
  console.log(`bluesurf — Blue Surf CLI

  bluesurf setup [--all | --cursor --codex --claude] [--workstore path|local]
               [--workstore-root path] [--tickets-dir name] [--sprints-dir name]
               [--project code] [--delete-folder | --no-delete-folder]
               [--download-attachments | --no-download-attachments]
               [--after-pull ask|grill|implement]
  bluesurf init [--cwd path] [--project code] [--in-repo] [--tracked | --no-tracked]
  bluesurf login | doctor | paths [--ticket CODE] [--cwd path] [--json] | pr-gates [--cwd path] [--base origin/dev] [--json] | upgrade [--with-matt]
  bluesurf config get <dot.key> [--cwd path]
  bluesurf agents phase <0-5|name|plan-template>
  bluesurf mcp
  bluesurf ticket <CODE> | ticket read <CODE> <detail|plan|pull|implementation-log> | ticket-done <CODE>
  bluesurf sprint | sprint-review | mine | move | comment | tag | daily-report
  Use --cwd <path> on workstore-aware commands. Global flags: --project, --json, --yes, --all, --headed
`);
}