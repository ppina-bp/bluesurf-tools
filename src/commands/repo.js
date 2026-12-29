import { initCommand } from "./init.js";
import { pathsCommand } from "./paths.js";
import { doctorCommand } from "./doctor.js";
import { printRepoHelp } from "../cli-help.js";
import { parseCommonArgs } from "../argv.js";

export async function repoCommand(argv) {
  const { options, positional } = parseCommonArgs(argv);
  if (options.help || positional[0] === "help") {
    printRepoHelp();
    return 0;
  }
  if (positional.length === 0) {
    printRepoHelp();
    return 1;
  }

  const sub = positional[0];
  const rest = positional.slice(1);

  switch (sub) {
    case "init":
      return initCommand([...rest, ...flagParts(options)]);
    case "paths":
      return pathsCommand([...rest, ...flagParts(options)]);
    case "doctor":
      return doctorCommand([...rest, ...flagParts(options)]);
    default:
      console.error(`Unknown repo subcommand: ${sub}`);
      printRepoHelp();
      return 1;
  }
}

function flagParts(options) {
  const parts = [];
  if (options.cwd) parts.push("--cwd", options.cwd);
  if (options.json) parts.push("--json");
  return parts;
}