import { parseCommonArgs } from "../argv.js";
import { parseTicketKey } from "../model.js";
import { loadRuntimeContext } from "../runtime-context.js";
import { failIfTicketProjectMismatch } from "./ticket-project-guard.js";
import { deprecate } from "../legacy-cli.js";
import { ticketPullCommand } from "./ticket.js";
import { ticketReadCommand } from "./ticket-read.js";
import { ticketDoneCommand } from "./ticket-done.js";
import { moveCommand } from "./move.js";
import { commentCommand } from "./comment.js";
import { tagCommand } from "./tag.js";
import { parseCommonArgs as parseArgs } from "../argv.js";
import { buildTicketOnlyPathsReport, formatPathsError } from "../workstore-paths.js";
import { runTicketStageCheck, runTicketStatus, parseCheckStage } from "../ticket-phase-check.js";

const ACTIONS = new Set(["pull", "read", "paths", "status", "check", "done", "move", "comment", "tag"]);

function ticketUsage(json) {
  const message =
    "Usage: bluesurf ticket <CODE> pull|read|paths|status|check|done|move|comment|tag …";
  if (json) console.log(JSON.stringify({ ok: false, error: message }, null, 2));
  else console.error(message);
  return 1;
}

function flagArgv(options) {
  const parts = [];
  if (options.cwd) parts.push("--cwd", options.cwd);
  if (options.projectCode) parts.push("--project", options.projectCode);
  if (options.json) parts.push("--json");
  if (options.headless === false) parts.push("--headed");
  if (options.yes) parts.push("--yes");
  if (options.all) parts.push("--all");
  return parts;
}

export async function ticketRouterCommand(argv, { deprecatedFrom } = {}) {
  if (deprecatedFrom) deprecate(`bluesurf ticket <CODE> <action>`, deprecatedFrom);
  const { options, positional } = parseCommonArgs(argv);
  const [code, action, ...rest] = positional;

  if (!code) return ticketUsage(options.json);

  try {
    parseTicketKey(code);
  } catch (error) {
    if (options.json) console.log(JSON.stringify({ ok: false, error: error.message }, null, 2));
    else console.error(error.message);
    return 1;
  }

  const verb = action ?? "pull";
  if (!action) deprecate(`bluesurf ticket ${code} pull`, "bluesurf ticket <CODE> (pull implied)");

  if (!ACTIONS.has(verb)) {
    console.error(`Unknown ticket action: ${verb}`);
    return ticketUsage(options.json);
  }

  const passthrough = [code, ...rest, ...flagArgv(options)];

  switch (verb) {
    case "pull":
      return ticketPullCommand([code, ...flagArgv(options)]);
    case "read":
      return ticketReadCommand(passthrough);
    case "done":
      return ticketDoneCommand([code, ...flagArgv(options)]);
    case "move":
      return moveCommand(passthrough);
    case "comment":
      return commentCommand(passthrough);
    case "tag":
      return tagCommand(passthrough);
    case "paths":
      return ticketPathsSubcommand(code, options);
    case "status":
      return ticketStatusSubcommand(code, options);
    case "check":
      return ticketCheckSubcommand(code, rest[0], options);
    default:
      return ticketUsage(options.json);
  }
}

async function loadTicketCtx(options, code) {
  const ctx = await loadRuntimeContext({ cwd: options.cwd, projectCode: options.projectCode });
  const mismatch = failIfTicketProjectMismatch(code, ctx.projectCode);
  if (mismatch != null) throw Object.assign(new Error("project_mismatch"), { code: mismatch });
  return ctx;
}

async function ticketPathsSubcommand(code, options) {
  try {
    const ctx = await loadTicketCtx(options, code);
    const report = await buildTicketOnlyPathsReport({ ctx, code });
    if (options.json) console.log(JSON.stringify(report, null, 2));
    else {
      for (const [key, value] of Object.entries(report)) {
        if (key === "schema_version" || key === "ok") continue;
        console.log(`${key}: ${value}`);
      }
    }
    return 0;
  } catch (error) {
    if (error.code === "project_mismatch") return error.code;
    if (options.json) console.log(JSON.stringify(formatPathsError(error, { json: true }), null, 2));
    else console.error(error.message ?? error);
    return 1;
  }
}

async function ticketStatusSubcommand(code, options) {
  try {
    const ctx = await loadTicketCtx(options, code);
    const report = await runTicketStatus({ ctx, code, cwd: options.cwd });
    if (options.json) console.log(JSON.stringify(report, null, 2));
    else {
      console.log(`ok: ${report.ok}`);
      console.log(`next_action: ${report.next_action}`);
      for (const [stage, result] of Object.entries(report.stages)) {
        console.log(`${stage}: ${result.ok ? "pass" : "fail"}`);
        for (const issue of result.issues ?? []) console.log(`  - ${issue}`);
      }
    }
    return report.ok ? 0 : 1;
  } catch (error) {
    if (error.code === "project_mismatch") return error.code;
    if (options.json) console.log(JSON.stringify({ ok: false, error: error.message }, null, 2));
    else console.error(error.message ?? error);
    return 1;
  }
}

async function ticketCheckSubcommand(code, stageRaw, options) {
  if (!stageRaw) {
    console.error("Usage: bluesurf ticket <CODE> check implement|acceptance|deliver");
    return 1;
  }
  const stage = parseCheckStage(stageRaw);
  if (!["implement", "acceptance", "deliver"].includes(stage)) {
    console.error("Usage: bluesurf ticket <CODE> check implement|acceptance|deliver");
    return 1;
  }
  try {
    const ctx = await loadTicketCtx(options, code);
    const report = await runTicketStageCheck({ ctx, code, stage, cwd: options.cwd });
    if (options.json) console.log(JSON.stringify({ schema_version: 1, ...report }, null, 2));
    else {
      console.log(`${report.stage}: ${report.ok ? "pass" : "fail"}`);
      for (const issue of report.issues ?? []) console.log(`issue: ${issue}`);
    }
    return report.ok ? 0 : 1;
  } catch (error) {
    if (error.code === "project_mismatch") return error.code;
    console.error(error.message ?? error);
    return 1;
  }
}

/** @deprecated alias */
export async function ticketDoneAliasCommand(argv) {
  deprecate("bluesurf ticket <CODE> done", "bluesurf ticket-done");
  const { options, positional } = parseArgs(argv);
  const code = positional.find((a) => !a.startsWith("-"));
  return ticketRouterCommand([code, "done", ...flagArgv(options)]);
}