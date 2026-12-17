import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createMcpServer } from "../src/mcp/server.js";
import { MCP_TOOL_IDS } from "../src/mcp/query-actions.js";

describe("createMcpServer", () => {
  it("registers all v0 query tools", async () => {
    const server = await createMcpServer();
    const names = Object.keys(server._registeredTools).sort();
    assert.deepEqual(names, [...MCP_TOOL_IDS].sort());
  });
});