import { parseCommonArgs } from "../argv.js";
import { loadRuntimeContext } from "../runtime-context.js";
import { parseTicketKey } from "../model.js";
import { failIfTicketProjectMismatch } from "./ticket-project-guard.js";
import { createSessionClient } from "../session.js";

function parseTagArgv(argv) {
  const { options, positional } = parseCommonArgs(argv);
  const adds = [];
  const removes = [];
  const rest = [];
  for (let i = 0; i < positional.length; i++) {
    const arg = positional[i];
    if (arg === "--add" && positional[i + 1]) {
      adds.push(positional[++i]);
      continue;
    }
    if (arg === "--remove" && positional[i + 1]) {
      removes.push(positional[++i]);
      continue;
    }
    rest.push(arg);
  }
  return { options, code: rest[0], adds, removes };
}

function describeTagPlan(plan) {
  const parts = [];
  for (const entry of plan.adds) {
    parts.push(`+${entry.name}`);
  }
  for (const entry of plan.removes) {
    parts.push(`-${entry.name}`);
  }
  for (const entry of plan.skipped) {
    parts.push(`(${entry.action} ${entry.name}: ${entry.reason})`);
  }
  return parts.join(", ") || "no tag changes";
}

export async function tagCommand(argv) {
  const { options, code, adds, removes } = parseTagArgv(argv);
  if (!code) {
    console.error("Usage: bluesurf ticket <CODE> tag --add <TAG> [--add …] [--remove <TAG>] [--yes] [--json]");
    return 1;
  }
  parseTicketKey(code);
  const ctx = await loadRuntimeContext({ cwd: options.cwd, projectCode: options.projectCode });
  const mismatch = failIfTicketProjectMismatch(code, ctx.projectCode);
  if (mismatch != null) return mismatch;
  const client = await createSessionClient({
    origin: ctx.origin,
    headless: options.headless,
    session: ctx.session,
  });
  try {
    const plan = await client.planTagChange(code, { add: adds, remove: removes });

    if (plan.unchanged) {
      if (options.json) {
        console.log(JSON.stringify({ ...plan, action: "unchanged" }, null, 2));
      } else {
        console.log(`${code} tags unchanged. ${describeTagPlan(plan)}`);
      }
      return 0;
    }

    if (!options.yes) {
      if (options.json) {
        console.log(JSON.stringify({ ...plan, action: "preview" }, null, 2));
      } else {
        console.log(`Would update ${code} tags: ${describeTagPlan(plan)}`);
        console.log("Nothing changed. Re-run with --yes to apply.");
      }
      return 0;
    }

    await client.applyTagChanges(plan);
    if (options.json) {
      console.log(JSON.stringify({ ...plan, action: "applied" }, null, 2));
    } else {
      console.log(`Updated ${code} tags: ${describeTagPlan({ ...plan, skipped: plan.skipped })}`);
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