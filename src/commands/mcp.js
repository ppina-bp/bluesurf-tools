import { runMcpServer } from "../mcp/server.js";

export async function mcpCommand() {
  await runMcpServer();
  return 0;
}