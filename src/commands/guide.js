import { readFile, access } from "node:fs/promises";
import { resolvePhaseDoc, listPhaseDocIds } from "../agents-phase-docs.js";
import { packageRoot } from "../paths.js";
import { parseCommonArgs } from "../argv.js";
import { printGuideList } from "../cli-help.js";

export async function guideCommand(argv) {
  const { options, positional } = parseCommonArgs(argv);
  if (options.help || positional.includes("--list") || positional[0] === "list") {
    printGuideList(listPhaseDocIds());
    return 0;
  }
  const phaseId = positional.find((a) => !a.startsWith("-"));
  if (!phaseId || positional.filter((a) => !a.startsWith("-")).length > 1) {
    console.error("Usage: bluesurf guide <id> | bluesurf guide --list");
    console.error(`Valid ids: ${listPhaseDocIds().join(", ")}`);
    return 1;
  }

  let resolved;
  try {
    resolved = resolvePhaseDoc(packageRoot(), phaseId);
  } catch (error) {
    console.error(error.message ?? error);
    return 1;
  }

  try {
    await access(resolved.absPath);
    const markdown = await readFile(resolved.absPath, "utf8");
    process.stdout.write(markdown);
    if (!markdown.endsWith("\n")) process.stdout.write("\n");
    return 0;
  } catch (error) {
    if (error.code === "ENOENT") {
      console.error(`Guide not found: ${resolved.absPath}`);
    } else {
      console.error(error.message ?? error);
    }
    return 1;
  }
}