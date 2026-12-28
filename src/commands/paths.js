import { parseCommonArgs } from "../argv.js";
import { loadRuntimeContext } from "../runtime-context.js";
import { buildWorkstorePathsReport, formatPathsError } from "../workstore-paths.js";

function parsePathsArgs(argv) {
  const filtered = [];
  let ticketCode;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--ticket" && argv[i + 1]) {
      ticketCode = argv[++i];
      continue;
    }
    filtered.push(arg);
  }
  const { options, positional } = parseCommonArgs(filtered);
  if (positional.length > 0) {
    throw new Error(`Unknown argument: ${positional[0]}`);
  }
  return { options, ticketCode };
}

export async function pathsCommand(argv) {
  let options;
  let ticketCode;
  try {
    ({ options, ticketCode } = parsePathsArgs(argv));
  } catch (error) {
    if (argv.includes("--json")) {
      console.log(JSON.stringify(formatPathsError(error, { json: true }), null, 2));
    } else {
      console.error(error.message ?? error);
      console.error("Usage: bluesurf paths [--ticket <CODE>] [--cwd path] [--json]");
    }
    return 1;
  }

  try {
    const ctx = await loadRuntimeContext({ cwd: options.cwd, projectCode: options.projectCode });
    const report = await buildWorkstorePathsReport({ ctx, code: ticketCode });
    if (options.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      for (const [key, value] of Object.entries(report)) {
        if (key === "schema_version" || key === "ok") continue;
        console.log(`${key}: ${value}`);
      }
    }
    return 0;
  } catch (error) {
    if (options.json) {
      console.log(JSON.stringify(formatPathsError(error, { json: true }), null, 2));
    } else {
      console.error(error.message ?? error);
    }
    return 1;
  }
}