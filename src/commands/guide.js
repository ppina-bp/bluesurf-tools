import { readFile, access } from "node:fs/promises";
import { resolvePhaseDoc, listPhaseDocIds } from "../agents-phase-docs.js";
import { packageRoot } from "../paths.js";
import { deprecate } from "../legacy-cli.js";

export async function guideCommand(argv, { deprecatedFrom } = {}) {
  if (deprecatedFrom) deprecate(`bluesurf guide <id>`, deprecatedFrom);
  const phaseId = argv.find((a) => !a.startsWith("-"));
  if (!phaseId || argv.filter((a) => !a.startsWith("-")).length > 1) {
    console.error("Usage: bluesurf guide <id>");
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