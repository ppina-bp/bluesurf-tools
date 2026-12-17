import { getConfigValue } from "../config/merge.js";
import { loadMergedConfig } from "../config/load.js";
import { fetchDailyReportBundle } from "../daily-report.js";
import { groupMyTickets } from "../model.js";
import { runDoctor } from "../doctor.js";
import { pathExists } from "../paths.js";
import { sessionPaths } from "../runtime-context.js";
import path from "node:path";
import { userHome } from "../paths.js";

export async function actionSessionStatus({ cwd, home = userHome(), doctor = runDoctor }) {
  const report = await doctor({ home, cwd });
  return { ok: report.ok, issues: report.issues };
}

export async function actionConfigGet({ key, cwd, project_code: projectCode, home = userHome() }) {
  if (!key?.trim()) {
    throw new Error("key is required");
  }
  const { config } = await loadMergedConfig({ cwd, home, projectCode });
  const value = getConfigValue(config, key.trim());
  if (value === undefined) {
    throw new Error(`Unknown or unset config key: ${key}`);
  }
  return { key: key.trim(), value };
}

export async function actionGetCurrentUser({ withClient }) {
  return withClient(async (_ctx, client) => client.getCurrentUser());
}

export async function actionListMyProjects({ withClient }) {
  return withClient(async (_ctx, client) => client.listMyProjects());
}

export async function actionGetWorkItem({ code, withClient }) {
  if (!code?.trim()) throw new Error("code is required");
  return withClient(async (_ctx, client) => client.getWorkItem(code.trim()));
}

export async function actionGetTicketNote({ code, withClient }) {
  if (!code?.trim()) throw new Error("code is required");
  return withClient(async (ctx, client) =>
    client.getTicketNote(code.trim(), {
      descriptionFormat: ctx.config.ticket?.description ?? "html",
      bugsDetectedTag: ctx.config.ticket?.bugs_detected_tag ?? "Bugs Detected",
    }),
  );
}

export async function actionMine({ include_done: includeDone = false, withClient }) {
  return withClient(async (ctx, client) => {
    const useAll = includeDone ?? ctx.config.mine?.include_done ?? false;
    const items = await client.listMyWorkItems(ctx.projectCode);
    return groupMyTickets(items, { all: useAll });
  });
}

export async function actionGetBoards({ withClient }) {
  return withClient(async (ctx, client) => client.getBoards(ctx.projectCode));
}

export async function actionDailyReportFetch({ date, withClient }) {
  if (!date?.trim()) throw new Error("date is required (YYYY-MM-DD)");
  return withClient(async (_ctx, client) => fetchDailyReportBundle(client, date.trim()));
}

export async function actionListWorkItemFiles({ code, withClient }) {
  if (!code?.trim()) throw new Error("code is required");
  return withClient(async (_ctx, client) => client.listWorkItemFiles(code.trim()));
}

export const MCP_TOOL_IDS = [
  "bluesurf_session_status",
  "bluesurf_config_get",
  "bluesurf_get_current_user",
  "bluesurf_list_my_projects",
  "bluesurf_get_work_item",
  "bluesurf_get_ticket_note",
  "bluesurf_mine",
  "bluesurf_get_boards",
  "bluesurf_daily_report_fetch",
  "bluesurf_list_work_item_files",
];

export async function runQueryAction(name, args, deps) {
  const { withSurfClient, home, cwd: defaultCwd } = deps;
  const cwd = args.cwd ?? defaultCwd;
  const contextOpts = { cwd, project_code: args.project_code, home };

  const withClient = (fn) => withSurfClient(contextOpts, fn);

  switch (name) {
    case "bluesurf_session_status":
      return actionSessionStatus({ cwd, home, doctor: deps.doctor });
    case "bluesurf_config_get":
      return actionConfigGet({ key: args.key, ...contextOpts });
    case "bluesurf_get_current_user":
      return actionGetCurrentUser({ withClient });
    case "bluesurf_list_my_projects":
      return actionListMyProjects({ withClient });
    case "bluesurf_get_work_item":
      return actionGetWorkItem({ code: args.code, withClient });
    case "bluesurf_get_ticket_note":
      return actionGetTicketNote({ code: args.code, withClient });
    case "bluesurf_mine":
      return actionMine({ include_done: args.include_done, withClient });
    case "bluesurf_get_boards":
      return actionGetBoards({ withClient });
    case "bluesurf_daily_report_fetch":
      return actionDailyReportFetch({ date: args.date, withClient });
    case "bluesurf_list_work_item_files":
      return actionListWorkItemFiles({ code: args.code, withClient });
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

/** @returns {Promise<boolean>} */
export async function cursorHasOfficialMcp(home = userHome()) {
  const filePath = path.join(home, ".cursor", "mcp.json");
  if (!(await pathExists(filePath))) return false;
  try {
    const { readFile } = await import("node:fs/promises");
    const doc = JSON.parse(await readFile(filePath, "utf8"));
    const entry = doc?.mcpServers?.bluesurf;
    return Boolean(entry?.command && Array.isArray(entry.args) && entry.args.includes("mcp"));
  } catch {
    return false;
  }
}