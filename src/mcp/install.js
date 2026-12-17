import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { readTomlFile, writeTomlFile } from "../config/toml.js";
import { pathExists } from "../paths.js";

export const OFFICIAL_MCP_ID = "bluesurf";
export const LEGACY_MCP_IDS = new Set(["bluesurf", "user-bluesurf"]);

export function officialStdioMcpEntry() {
  return {
    command: "bluesurf",
    args: ["mcp"],
  };
}

export function officialCursorMcpEntry() {
  return officialStdioMcpEntry();
}

export function officialClaudeMcpEntry() {
  return {
    type: "stdio",
    ...officialStdioMcpEntry(),
  };
}

export function officialCodexMcpEntry() {
  return {
    ...officialStdioMcpEntry(),
    enabled: true,
  };
}

async function readJsonFile(filePath, fallback) {
  try {
    const text = await readFile(filePath, "utf8");
    return JSON.parse(text);
  } catch (error) {
    if (error.code === "ENOENT") return structuredClone(fallback);
    throw error;
  }
}

async function writeJsonFile(filePath, data) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

function stripLegacyMcpServers(mcpServers = {}) {
  const next = { ...mcpServers };
  for (const id of LEGACY_MCP_IDS) {
    if (id !== OFFICIAL_MCP_ID) delete next[id];
  }
  return next;
}

export async function installCursorMcp(home) {
  const filePath = path.join(home, ".cursor", "mcp.json");
  const doc = await readJsonFile(filePath, { mcpServers: {} });
  if (!doc.mcpServers || typeof doc.mcpServers !== "object") doc.mcpServers = {};
  doc.mcpServers = stripLegacyMcpServers(doc.mcpServers);
  doc.mcpServers[OFFICIAL_MCP_ID] = officialCursorMcpEntry();
  await writeJsonFile(filePath, doc);
  return filePath;
}

export async function installClaudeMcp(home) {
  const filePath = path.join(home, ".claude.json");
  const doc = await readJsonFile(filePath, {});
  if (!doc.mcpServers || typeof doc.mcpServers !== "object") doc.mcpServers = {};
  doc.mcpServers = stripLegacyMcpServers(doc.mcpServers);
  doc.mcpServers[OFFICIAL_MCP_ID] = officialClaudeMcpEntry();
  await writeJsonFile(filePath, doc);
  return filePath;
}

export async function installCodexMcp(home) {
  const filePath = path.join(home, ".codex", "config.toml");
  let doc = {};
  if (await pathExists(filePath)) {
    doc = await readTomlFile(filePath);
  }
  if (!doc.mcp_servers || typeof doc.mcp_servers !== "object") {
    doc.mcp_servers = {};
  }
  for (const id of LEGACY_MCP_IDS) {
    if (id !== OFFICIAL_MCP_ID) delete doc.mcp_servers[id];
  }
  doc.mcp_servers[OFFICIAL_MCP_ID] = officialCodexMcpEntry();
  await writeTomlFile(filePath, doc);
  return filePath;
}

const INSTALLERS = {
  cursor: installCursorMcp,
  codex: installCodexMcp,
  claude: installClaudeMcp,
};

export async function installMcpForHarnesses({ home, harnesses }) {
  const paths = [];
  for (const harness of harnesses) {
    const install = INSTALLERS[harness];
    if (install) paths.push(await install(home));
  }
  return paths;
}