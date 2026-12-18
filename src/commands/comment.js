import { parseCommonArgs } from "../argv.js";
import { loadRuntimeContext } from "../runtime-context.js";
import { parseTicketKey } from "../model.js";
import { failIfTicketProjectMismatch } from "./ticket-project-guard.js";
import { readCommentBody } from "../read-body.js";
import { createSessionClient } from "../session.js";

function parseCommentArgv(argv) {
  const { options, positional } = parseCommonArgs(argv);
  let bodyFile;
  const rest = [];
  for (let i = 0; i < positional.length; i++) {
    const arg = positional[i];
    if (arg === "--body-file" && positional[i + 1]) {
      bodyFile = positional[++i];
      continue;
    }
    rest.push(arg);
  }
  const [code, ...messageParts] = rest;
  return { options, code, message: messageParts.join(" "), bodyFile };
}

export async function commentCommand(argv) {
  const { options, code, message, bodyFile } = parseCommentArgv(argv);
  if (!code) {
    console.error(
      'Usage: bluesurf comment <CODE> ["one-line message"] [--body-file path] [--yes] [--json] (or pipe body on stdin)',
    );
    return 1;
  }
  parseTicketKey(code);
  const ctx = await loadRuntimeContext({ cwd: options.cwd, projectCode: options.projectCode });
  const mismatch = failIfTicketProjectMismatch(code, ctx.projectCode);
  if (mismatch != null) return mismatch;
  const plainText = await readCommentBody({ message, bodyFile });
  if (!plainText?.trim()) {
    console.error("Comment body is required (argument, --body-file, or stdin).");
    return 1;
  }
  const client = await createSessionClient({
    origin: ctx.origin,
    headless: options.headless,
    session: ctx.session,
  });
  try {
    const plan = await client.planComment(code, plainText);

    if (!options.yes) {
      if (options.json) {
        console.log(JSON.stringify({ ...plan, action: "preview" }, null, 2));
      } else {
        console.log(`Would post comment on ${code}: ${plan.excerpt}`);
        console.log("Nothing changed. Re-run with --yes to publish.");
      }
      return 0;
    }

    await client.publishComment(plan);
    if (options.json) {
      console.log(JSON.stringify({ ...plan, action: "published" }, null, 2));
    } else {
      console.log(`Posted comment on ${code}.`);
    }

    try {
      await client.notifyProjectUpdated(plan.projectCode, plan.workItemId);
    } catch (error) {
      if (!options.json) {
        console.log(`(Board refresh notice not sent: ${error.message}. Teammates see it on reload.)`);
      }
    }
    return 0;
  } finally {
    await client.close();
  }
}