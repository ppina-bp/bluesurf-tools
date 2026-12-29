import { parseCommonArgs } from "../argv.js";
import { loadRuntimeContext } from "../runtime-context.js";
import { createSessionClient } from "../session.js";
import { exportSprint } from "../export-sprint.js";
import { exportSprintReview } from "../export-sprint-review.js";
import {
  formatMyTickets,
  groupMyTickets,
  listMyCurrentSprintWorkItemsFromItems,
  filterItemsBySprintNumber,
  toSprintRow,
  toSprintNote,
  sprintMineJsonPayload,
  sortSprintRowsByPriority,
} from "../model.js";
import { isSprintSelector, parseSprintSelector, resolveTargetSprintNumber } from "../sprint-select.js";
import { listSprintsFromWorkItems } from "../sprint-list.js";
import { printSprintHelp } from "../cli-help.js";

const SUBS = new Set(["note", "mine", "review", "list"]);

function usage() {
  printSprintHelp();
  return 1;
}

function parseSprintArgv(argv) {
  const { options, positional } = parseCommonArgs(argv);
  if (options.help || positional[0] === "help") return { help: true, options };

  if (positional[0] === "list") {
    return { options, selector: null, sub: "list", error: false };
  }

  let selector = "current";
  let sub;
  let i = 0;
  if (positional[i] && isSprintSelector(positional[i])) {
    selector = positional[i++];
  }
  sub = positional[i];
  if (!sub || !SUBS.has(sub)) return { error: true, options };
  if (selector === "all" && sub !== "mine") {
    console.error('"all" is only valid with sprint all mine');
    return { error: true, options };
  }
  return { options, selector, sub, error: false };
}

async function writeSprintNoteForNumber({ client, vault, projectCode, sprintNumber, sort, review }) {
  if (sprintNumber === null || sprintNumber === undefined) {
    return { notePath: null, message: "Could not resolve sprint number." };
  }
  const rows = await client.listMySprintRows(projectCode, sprintNumber, { sort });
  if (rows.length === 0) {
    return { notePath: null, message: `No assigned tickets on Sprint ${sprintNumber}.` };
  }
  const sprintLabel = rows[0]?.sprint ?? `Sprint ${sprintNumber}`;
  const notePath = await vault.writeSprint(
    sprintLabel,
    toSprintNote(rows, { ticketsDir: vault.ticketsDir, review }),
  );
  return { notePath, rows, sprint: sprintLabel };
}

export async function sprintRouterCommand(argv) {
  const parsed = parseSprintArgv(argv);
  if (parsed.help) {
    printSprintHelp();
    return 0;
  }
  if (parsed.error) return usage();

  const { options, selector, sub } = parsed;

  const ctx = await loadRuntimeContext({ cwd: options.cwd, projectCode: options.projectCode });
  const client = await createSessionClient({
    origin: ctx.origin,
    headless: options.headless,
    session: ctx.session,
  });
  const sort = ctx.config.sprint?.sort ?? "priority";

  try {
    if (sub === "list") {
      const kanban = await client.listMyWorkItems(ctx.projectCode);
      const sprints = listSprintsFromWorkItems(kanban);
      const payload = { schema_version: 1, project_code: ctx.projectCode, sprints };
      if (options.json) console.log(JSON.stringify(payload, null, 2));
      else if (sprints.length === 0) console.log("No sprints on your assigned tickets.");
      else {
        for (const row of sprints) console.log(`${row.number}\t${row.name}`);
      }
      return 0;
    }

    let sprintSel;
    try {
      sprintSel = parseSprintSelector(selector);
    } catch (error) {
      console.error(error.message);
      return 1;
    }

    if (sub === "note") {
      if (sprintSel.kind === "current") {
        const result = await exportSprint({
          client,
          vault: ctx.vault,
          projectCode: ctx.projectCode,
          sort,
        });
        console.log(`Wrote ${result.notePath}`);
        return 0;
      }
      const items = await client.listMyWorkItems(ctx.projectCode);
      const target = resolveTargetSprintNumber(sprintSel, items);
      const review = sprintSel.kind === "previous";
      const result = await writeSprintNoteForNumber({
        client,
        vault: ctx.vault,
        projectCode: ctx.projectCode,
        sprintNumber: target,
        sort,
        review,
      });
      if (result.notePath) console.log(`Wrote ${result.notePath}`);
      else console.log(result.message ?? "No sprint note written.");
      return result.notePath ? 0 : 1;
    }

    if (sub === "review") {
      const items = await client.listMyWorkItems(ctx.projectCode);
      let sprintNumber;
      if (sprintSel.kind === "number") sprintNumber = sprintSel.number;
      else if (sprintSel.kind === "previous") sprintNumber = resolveTargetSprintNumber(sprintSel, items);
      else sprintNumber = resolveTargetSprintNumber(parseSprintSelector("previous"), items);

      const result = await exportSprintReview({
        client,
        vault: ctx.vault,
        projectCode: ctx.projectCode,
        sprintNumber,
        sort,
      });
      if (result.notePath) console.log(`Wrote ${result.notePath}`);
      else console.log(result.message ?? "No sprint review note written.");
      return result.notePath ? 0 : 1;
    }

    if (sub === "mine") {
      const items = await client.listMyWorkItems(ctx.projectCode);
      if (sprintSel.kind === "all") {
        const groups = groupMyTickets(items, { all: true });
        if (options.json) console.log(JSON.stringify(groups, null, 2));
        else if (groups.length === 0) console.log("No tickets assigned to you.");
        else console.log(formatMyTickets(groups));
        return 0;
      }
      let sprintItems;
      if (sprintSel.kind === "current") {
        sprintItems = listMyCurrentSprintWorkItemsFromItems(items);
      } else {
        const target = resolveTargetSprintNumber(sprintSel, items);
        sprintItems = filterItemsBySprintNumber(items, target);
      }
      const rows = sortSprintRowsByPriority(sprintItems.map(toSprintRow));
      if (options.json) {
        console.log(
          JSON.stringify(sprintMineJsonPayload({ projectCode: ctx.projectCode, rows }), null, 2),
        );
      }
      else if (rows.length === 0) console.log("No tickets in this sprint.");
      else {
        for (const row of rows) console.log(`${row.code}  ${row.title}`);
      }
      return 0;
    }

    return usage();
  } finally {
    await client.close();
  }
}