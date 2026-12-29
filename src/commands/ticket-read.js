import { readFile, access } from "node:fs/promises";
import { parseCommonArgs } from "../argv.js";
import { loadRuntimeContext } from "../runtime-context.js";
import { parseTicketKey } from "../model.js";
import { failIfTicketProjectMismatch } from "./ticket-project-guard.js";
import { formatPathsError } from "../workstore-paths.js";

const READ_TARGETS = {
  detail: (vault, code) => vault.notePath(code),
  plan: (vault, code) => vault.planPath(code),
  pull: (vault, code) => vault.pullManifestPath(code),
  "implementation-log": (vault, code) => vault.implementationLogPath(code),
};

function usage(json) {
  const message = "Usage: bluesurf ticket <CODE> read <detail|plan|pull|implementation-log> [--cwd path] [--json]";
  if (json) {
    console.log(JSON.stringify({ ok: false, error: message }, null, 2));
  } else {
    console.error(message);
  }
  return 1;
}

export async function ticketReadCommand(argv) {
  const { options, positional } = parseCommonArgs(argv);
  const code = positional[0];
  const target = positional[1];
  if (!code || !target || positional.length > 2) {
    return usage(options.json);
  }

  const resolvePath = READ_TARGETS[target];
  if (!resolvePath) {
    const message = `Unknown read target "${target}". Use detail, plan, pull, or implementation-log.`;
    if (options.json) {
      console.log(JSON.stringify({ ok: false, error: message }, null, 2));
    } else {
      console.error(message);
    }
    return 1;
  }

  try {
    parseTicketKey(code);
  } catch (error) {
    if (options.json) {
      console.log(JSON.stringify(formatPathsError(error, { json: true }), null, 2));
    } else {
      console.error(error.message);
    }
    return 1;
  }

  let ctx;
  try {
    ctx = await loadRuntimeContext({ cwd: options.cwd, projectCode: options.projectCode });
  } catch (error) {
    if (options.json) {
      console.log(JSON.stringify(formatPathsError(error, { json: true }), null, 2));
    } else {
      console.error(error.message ?? error);
    }
    return 1;
  }

  const mismatch = failIfTicketProjectMismatch(code, ctx.projectCode);
  if (mismatch != null) {
    const message = `Ticket ${code} does not match Surf project ${ctx.projectCode} from .surf/project.toml.`;
    if (options.json) {
      console.log(JSON.stringify({ ok: false, error: message }, null, 2));
    } else {
      console.error(message);
    }
    return mismatch;
  }

  const filePath = resolvePath(ctx.vault, code);
  try {
    await access(filePath);
    const body = await readFile(filePath, "utf8");
    if (target === "pull" && options.json) {
      let manifest;
      try {
        manifest = JSON.parse(body);
      } catch {
        const message = "pull.json is not valid JSON";
        console.log(JSON.stringify({ ok: false, error: message, path: filePath }, null, 2));
        return 1;
      }
      console.log(JSON.stringify({ schema_version: 1, ok: true, code, manifest }, null, 2));
      return 0;
    }
    if (options.json && target !== "pull") {
      console.log(
        JSON.stringify(
          { schema_version: 1, ok: true, code, target, path: filePath, body },
          null,
          2,
        ),
      );
      return 0;
    }
    process.stdout.write(body);
    if (!body.endsWith("\n")) process.stdout.write("\n");
    return 0;
  } catch (error) {
    if (error.code === "ENOENT") {
      const message = `${target === "pull" ? "pull.json" : target} not found`;
      if (options.json) {
        console.log(JSON.stringify({ ok: false, error: message, path: filePath }, null, 2));
      } else {
        console.error(`${message}: ${filePath}`);
      }
      return 1;
    }
    if (options.json) {
      console.log(JSON.stringify(formatPathsError(error, { json: true, path: filePath }), null, 2));
    } else {
      console.error(error.message ?? error);
    }
    return 1;
  }
}