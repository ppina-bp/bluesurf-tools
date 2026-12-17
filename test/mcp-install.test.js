import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  installCursorMcp,
  installClaudeMcp,
  installCodexMcp,
  officialStdioMcpEntry,
} from "../src/mcp/install.js";
import { cursorHasOfficialMcp } from "../src/mcp/query-actions.js";
import { readTomlFile } from "../src/config/toml.js";

describe("installMcp", () => {
  /** @type {string} */
  let home;

  beforeEach(async () => {
    home = await mkdtemp(path.join(os.tmpdir(), "bluesurf-mcp-"));
  });

  afterEach(async () => {
    await rm(home, { recursive: true, force: true });
  });

  it("writes Cursor mcp.json and replaces user-bluesurf", async () => {
    const cursorDir = path.join(home, ".cursor");
    await import("node:fs/promises").then(({ mkdir, writeFile }) =>
      mkdir(cursorDir, { recursive: true }).then(() =>
        writeFile(
          path.join(cursorDir, "mcp.json"),
          JSON.stringify({
            mcpServers: {
              "user-bluesurf": { command: "old" },
              other: { command: "keep" },
            },
          }),
          "utf8",
        ),
      ),
    );
    await installCursorMcp(home);
    const doc = JSON.parse(await readFile(path.join(cursorDir, "mcp.json"), "utf8"));
    assert.deepEqual(doc.mcpServers.bluesurf, officialStdioMcpEntry());
    assert.equal(doc.mcpServers["user-bluesurf"], undefined);
    assert.equal(doc.mcpServers.other.command, "keep");
    assert.equal(await cursorHasOfficialMcp(home), true);
  });

  it("merges Claude user mcpServers", async () => {
    await installClaudeMcp(home);
    const doc = JSON.parse(await readFile(path.join(home, ".claude.json"), "utf8"));
    assert.equal(doc.mcpServers.bluesurf.type, "stdio");
    assert.deepEqual(doc.mcpServers.bluesurf.args, ["mcp"]);
  });

  it("merges Codex mcp_servers.bluesurf", async () => {
    await installCodexMcp(home);
    const doc = await readTomlFile(path.join(home, ".codex", "config.toml"));
    assert.equal(doc.mcp_servers.bluesurf.command, "bluesurf");
    assert.deepEqual(doc.mcp_servers.bluesurf.args, ["mcp"]);
  });
});