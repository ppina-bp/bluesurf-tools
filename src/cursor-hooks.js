import { access, chmod, copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { packageRoot } from "./paths.js";

const HOOK_SCRIPTS = ["surf-phase3-gate-stop.mjs", "surf-phase3-stop.mjs"];

export async function copyHookScripts(destDir) {
  const srcDir = path.join(packageRoot(), "cursor-hooks");
  await mkdir(destDir, { recursive: true });
  for (const name of HOOK_SCRIPTS) {
    const dest = path.join(destDir, name);
    await copyFile(path.join(srcDir, name), dest);
    try {
      await chmod(dest, 0o755);
    } catch {
      /* windows */
    }
  }
}

export function mergeHooksConfig(existing, fragment, { commandPrefix }) {
  const base = existing ? JSON.parse(existing) : { version: 1, hooks: {} };
  if (!base.hooks) base.hooks = {};
  const frag = typeof fragment === "string" ? JSON.parse(fragment) : fragment;
  for (const [event, entries] of Object.entries(frag)) {
    const mapped = entries.map((entry) => ({
      ...entry,
      command: entry.command.replace("./hooks/bluesurf/", commandPrefix),
    }));
    const current = base.hooks[event] ?? [];
    const keys = new Set(current.map((e) => `${e.command}|${e.matcher ?? ""}`));
    for (const entry of mapped) {
      const key = `${entry.command}|${entry.matcher ?? ""}`;
      if (!keys.has(key)) {
        current.push(entry);
        keys.add(key);
      }
    }
    base.hooks[event] = current;
  }
  return `${JSON.stringify(base, null, 2)}\n`;
}

export async function installUserCursorHooks(home) {
  const hooksDir = path.join(home, ".cursor", "hooks", "bluesurf");
  await copyHookScripts(hooksDir);
  const fragment = await readFile(path.join(packageRoot(), "cursor-hooks", "hooks.fragment.json"), "utf8");
  const hooksJsonPath = path.join(home, ".cursor", "hooks.json");
  let existing = null;
  try {
    existing = await readFile(hooksJsonPath, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const merged = mergeHooksConfig(existing, fragment, { commandPrefix: "./hooks/bluesurf/" });
  await mkdir(path.dirname(hooksJsonPath), { recursive: true });
  await writeFile(hooksJsonPath, merged);
  return HOOK_SCRIPTS;
}

export async function installProjectCursorHooks(repoRoot) {
  const hooksDir = path.join(repoRoot, ".cursor", "hooks", "bluesurf");
  await copyHookScripts(hooksDir);
  const fragment = await readFile(path.join(packageRoot(), "cursor-hooks", "hooks.fragment.json"), "utf8");
  const hooksJsonPath = path.join(repoRoot, ".cursor", "hooks.json");
  let existing = null;
  try {
    existing = await readFile(hooksJsonPath, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const merged = mergeHooksConfig(existing, fragment, {
    commandPrefix: ".cursor/hooks/bluesurf/",
  });
  await mkdir(path.dirname(hooksJsonPath), { recursive: true });
  await writeFile(hooksJsonPath, merged);
}

export async function installGithubTemplates(repoRoot) {
  const prTemplate = path.join(packageRoot(), "templates", "github", "PULL_REQUEST_TEMPLATE.md");
  const workflow = path.join(packageRoot(), "templates", "github", "workflows", "surf-pr-gates.yml");
  const destPr = path.join(repoRoot, ".github", "PULL_REQUEST_TEMPLATE.md");
  const destWf = path.join(repoRoot, ".github", "workflows", "surf-pr-gates.yml");
  await mkdir(path.join(repoRoot, ".github", "workflows"), { recursive: true });
  if (!await exists(destPr)) await copyFile(prTemplate, destPr);
  if (!await exists(destWf)) await copyFile(workflow, destWf);
}

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}