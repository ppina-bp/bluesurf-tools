import { readFile } from "node:fs/promises";
import { packageRoot } from "./paths.js";
import { setupCommand } from "./commands/setup.js";
import { loginCommand } from "./commands/login.js";
import { configGetCommand } from "./commands/config-get.js";
import { mcpCommand } from "./commands/mcp.js";
import { prGatesCommand } from "./commands/pr-gates.js";
import { dailyReportCommand } from "./commands/daily-report.js";
import { runUpgrade } from "./upgrade.js";
import { guideCommand } from "./commands/guide.js";
import { repoCommand } from "./commands/repo.js";
import { ticketRouterCommand, ticketDoneAliasCommand } from "./commands/ticket-router.js";
import { sprintRouterCommand } from "./commands/sprint-router.js";
import { agentsPhaseCommand } from "./commands/agents-phase.js";
import { moveCommand } from "./commands/move.js";
import { commentCommand } from "./commands/comment.js";
import { tagCommand } from "./commands/tag.js";
import { deprecate } from "./legacy-cli.js";
import { parseTicketKey } from "./model.js";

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

    if (command === "init") return await repoCommand(["init", ...rest], { deprecatedFrom: "bluesurf init" });
    if (command === "doctor") return await repoCommand(["doctor", ...rest], { deprecatedFrom: "bluesurf doctor" });
    if (command === "paths") return await legacyPathsCommand(rest);

    if (command === "agents" && rest[0] === "phase") return await agentsPhaseCommand(rest.slice(1));

    if (command === "ticket") return await ticketRouterCommand(rest);
    if (command === "ticket-done") return await ticketDoneAliasCommand(rest);

    if (command === "sprint") {
      if (rest.length === 0) {
        deprecate("bluesurf sprint current note", "bluesurf sprint");
        return sprintRouterCommand(["current", "note"]);
      }
      return await sprintRouterCommand(rest);
    }
    if (command === "sprint-review") return await legacySprintReviewCommand(rest);
    if (command === "mine") return await legacyMineCommand(rest);

    if (command === "pr-gates") {
      deprecate("bluesurf ticket <CODE> check implement|deliver", "bluesurf pr-gates");
      return await prGatesCommand(rest);
    }
    if (command === "move") return await legacyTicketWriteCommand("move", moveCommand, rest);
    if (command === "comment") return await legacyTicketWriteCommand("comment", commentCommand, rest);
    if (command === "tag") return await legacyTicketWriteCommand("tag", tagCommand, rest);

    if (command === "daily-report") return await dailyReportCommand(rest);

    console.error(`Unknown command: ${command}`);
    printHelp();
    return 1;
  } catch (error) {
    console.error(error.message ?? error);
    return 1;
  }
}

async function legacyPathsCommand(argv) {
  let ticketCode;
  const filtered = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--ticket" && argv[i + 1]) {
      ticketCode = argv[++i];
      continue;
    }
    filtered.push(argv[i]);
  }
  if (ticketCode) {
    deprecate(`bluesurf ticket ${ticketCode} paths`, "bluesurf paths --ticket");
    try {
      parseTicketKey(ticketCode);
    } catch (error) {
      console.error(error.message);
      return 1;
    }
    return ticketRouterCommand([ticketCode, "paths", ...filtered]);
  }
  deprecate("bluesurf repo paths", "bluesurf paths");
  return repoCommand(["paths", ...argv]);
}

async function legacySprintReviewCommand(argv) {
  deprecate("bluesurf sprint previous review (or sprint <N> review)", "bluesurf sprint-review");
  let sprintNum;
  const flags = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--sprint" && argv[i + 1]) {
      sprintNum = argv[++i];
      continue;
    }
    if (!argv[i].startsWith("-") && sprintNum === undefined && /^\d+$/.test(argv[i])) {
      sprintNum = argv[i];
      continue;
    }
    flags.push(argv[i]);
  }
  return sprintRouterCommand([sprintNum ?? "previous", "review", ...flags]);
}

async function legacyMineCommand(argv) {
  const all = argv.includes("--all");
  deprecate(all ? "bluesurf sprint all mine" : "bluesurf sprint current mine", "bluesurf mine");
  const passthrough = argv.filter((a) => a !== "--all");
  return sprintRouterCommand([all ? "all" : "current", "mine", ...passthrough]);
}

async function legacyTicketWriteCommand(verb, fn, argv) {
  const code = argv.find((a) => !a.startsWith("-") && /^[A-Z]+-\d+$/.test(a));
  if (code) deprecate(`bluesurf ticket ${code} ${verb}`, `bluesurf ${verb}`);
  return fn(argv);
}

function printHelp() {
  console.log(`bluesurf — Blue Surf CLI

  bluesurf setup | login | upgrade [--with-matt] | config get <key> [--cwd path]
  bluesurf guide <id>                    # ready, pull, plan, implement, acceptance, deliver, …
  bluesurf repo init | paths | doctor [--cwd path] [--json]

  bluesurf ticket <CODE> pull|read|paths|status|check|done|move|comment|tag …
  bluesurf sprint [current|previous|<N>|all] note|mine|review

  bluesurf daily-report fetch|plan|apply <date> …
  Deprecated aliases: init, doctor, paths, ticket-done, sprint, sprint-review, mine, move, comment, tag, agents phase, pr-gates

  Use --cwd <path> on workstore-aware commands. Flags: --project, --json, --yes, --all, --headed
`);
}