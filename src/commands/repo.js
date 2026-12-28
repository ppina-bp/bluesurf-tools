import { initCommand } from "./init.js";
import { pathsCommand } from "./paths.js";
import { doctorCommand } from "./doctor.js";
import { deprecate } from "../legacy-cli.js";

export async function repoCommand(argv, { deprecatedFrom } = {}) {
  if (deprecatedFrom) deprecate(`bluesurf repo ${argv[0] ?? "<subcommand>"}`, deprecatedFrom);
  const sub = argv.find((a) => !a.startsWith("-"));
  const rest = sub ? argv.slice(argv.indexOf(sub) + 1) : [];

  if (!sub) {
    console.error("Usage: bluesurf repo init | paths | doctor");
    return 1;
  }

  switch (sub) {
    case "init":
      return initCommand(rest);
    case "paths":
      return pathsCommand(rest);
    case "doctor":
      return doctorCommand(rest);
    default:
      console.error(`Unknown repo subcommand: ${sub}`);
      console.error("Usage: bluesurf repo init | paths | doctor");
      return 1;
  }
}