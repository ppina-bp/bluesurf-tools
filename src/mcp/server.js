import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFile } from "node:fs/promises";
import { packageRoot } from "../paths.js";
import { withSurfClient } from "./runtime.js";
import { jsonToolResult, surfToolError } from "./json-result.js";
import { runQueryAction, MCP_TOOL_IDS } from "./query-actions.js";
import { runDoctor } from "../doctor.js";

const sharedContext = {
  cwd: z.string().optional().describe("Implementation repo for .surf/project.toml merge"),
  project_code: z.string().optional().describe("Override Surf project code for this call"),
};

async function handleTool(name, args) {
  try {
    const data = await runQueryAction(name, args, {
      withSurfClient,
      home: undefined,
      cwd: process.cwd(),
      doctor: runDoctor,
    });
    return jsonToolResult(data);
  } catch (error) {
    return surfToolError(error);
  }
}

export async function createMcpServer() {
  const pkg = JSON.parse(await readFile(`${packageRoot()}/package.json`, "utf8"));
  const server = new McpServer({
    name: "bluesurf",
    version: pkg.version ?? "0.0.0",
  });

  server.registerTool(
    "bluesurf_session_status",
    {
      description: "Health check: config, session cookie, workstore (subset of bluesurf doctor).",
      inputSchema: { ...sharedContext },
    },
    async (args) => handleTool("bluesurf_session_status", args),
  );

  server.registerTool(
    "bluesurf_config_get",
    {
      description: "Merged config value by dot key (same as bluesurf config get).",
      inputSchema: {
        key: z.string().describe("Dot path, e.g. ticket.done.delete_folder"),
        ...sharedContext,
      },
    },
    async (args) => handleTool("bluesurf_config_get", args),
  );

  server.registerTool(
    "bluesurf_get_current_user",
    {
      description: "Current Surf user (GET /api/instance/currentUser).",
      inputSchema: { ...sharedContext },
    },
    async (args) => handleTool("bluesurf_get_current_user", args),
  );

  server.registerTool(
    "bluesurf_list_my_projects",
    {
      description: "Projects for the current user.",
      inputSchema: { ...sharedContext },
    },
    async (args) => handleTool("bluesurf_list_my_projects", args),
  );

  server.registerTool(
    "bluesurf_get_work_item",
    {
      description: "Raw work item JSON by ticket code.",
      inputSchema: {
        code: z.string().describe("Ticket code, e.g. PRY-123"),
        ...sharedContext,
      },
    },
    async (args) => handleTool("bluesurf_get_work_item", args),
  );

  server.registerTool(
    "bluesurf_get_ticket_note",
    {
      description: "Structured ticket note (same as detail.md) without writing the workstore.",
      inputSchema: {
        code: z.string(),
        ...sharedContext,
      },
    },
    async (args) => handleTool("bluesurf_get_ticket_note", args),
  );

  server.registerTool(
    "bluesurf_mine",
    {
      description: "Assigned tickets grouped by sprint (read-only).",
      inputSchema: {
        include_done: z.boolean().optional().describe("Include DONE status"),
        ...sharedContext,
      },
    },
    async (args) => handleTool("bluesurf_mine", args),
  );

  server.registerTool(
    "bluesurf_get_boards",
    {
      description: "Board status columns for the resolved project (move targets).",
      inputSchema: { ...sharedContext },
    },
    async (args) => handleTool("bluesurf_get_boards", args),
  );

  server.registerTool(
    "bluesurf_daily_report_fetch",
    {
      description: "Daily report read bundle for a date (no plan/apply).",
      inputSchema: {
        date: z.string().describe("YYYY-MM-DD"),
        ...sharedContext,
      },
    },
    async (args) => handleTool("bluesurf_daily_report_fetch", args),
  );

  server.registerTool(
    "bluesurf_list_work_item_files",
    {
      description: "Attachment metadata with filenames (no file bytes).",
      inputSchema: {
        code: z.string(),
        ...sharedContext,
      },
    },
    async (args) => handleTool("bluesurf_list_work_item_files", args),
  );

  server.registerTool(
    "bluesurf_repo_paths",
    {
      description: "Workstore paths report (bluesurf repo paths / ticket paths layout). Optional code for ticket scope.",
      inputSchema: {
        code: z.string().optional().describe("Ticket code for ticket-scoped paths"),
        ...sharedContext,
      },
    },
    async (args) => handleTool("bluesurf_repo_paths", args),
  );

  server.registerTool(
    "bluesurf_ticket_status",
    {
      description: "Ticket phase status and next_action (bluesurf ticket CODE status --json).",
      inputSchema: {
        code: z.string(),
        ...sharedContext,
      },
    },
    async (args) => handleTool("bluesurf_ticket_status", args),
  );

  server.registerTool(
    "bluesurf_guide",
    {
      description: "Agent phase guide markdown (bluesurf guide) or list ids when list=true.",
      inputSchema: {
        id: z.string().optional().describe("Guide id, e.g. deliver"),
        list: z.boolean().optional().describe("Return valid guide ids only"),
      },
    },
    async (args) => handleTool("bluesurf_guide", args),
  );

  if (MCP_TOOL_IDS.length !== 13) {
    throw new Error(`Expected 13 MCP tools, got ${MCP_TOOL_IDS.length}`);
  }

  return server;
}

export async function runMcpServer() {
  const server = await createMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}