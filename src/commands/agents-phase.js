import { readFile, access } from "node:fs/promises";
import { parseCommonArgs } from "../argv.js";
import { resolvePhaseDoc, listPhaseDocIds } from "../agents-phase-docs.js";
import { packageRoot } from "../paths.js";

export async function agentsPhaseCommand(argv) {
  const { positional } = parseCommonArgs(argv);
  const phaseId = positional[0];
  if (!phaseId || positional.length > 1) {
    console.error("Usage: bluesurf agents phase <0-5|name|plan-template>");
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
      console.error(`Phase doc not found: ${resolved.absPath}`);
    } else {
      console.error(error.message ?? error);
    }
    return 1;
  }
}