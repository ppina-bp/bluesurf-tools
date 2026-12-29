import { access, readFile, rm, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const BLUESURF_HOOK_MARKERS = ["hooks/bluesurf/", "surf-phase3-gate-stop", "surf-phase3-stop"];

function isBluesurfHookEntry(entry) {
  const command = entry?.command ?? "";
  return BLUESURF_HOOK_MARKERS.some((marker) => command.includes(marker));
}

export function stripBluesurfHooksFromConfigJson(text) {
  let base;
  try {
    base = JSON.parse(text);
  } catch {
    return { changed: false, json: text };
  }
  if (!base.hooks || typeof base.hooks !== "object") {
    return { changed: false, json: text };
  }

  let changed = false;
  for (const [event, entries] of Object.entries(base.hooks)) {
    if (!Array.isArray(entries)) continue;
    const kept = entries.filter((entry) => !isBluesurfHookEntry(entry));
    if (kept.length !== entries.length) {
      changed = true;
      if (kept.length === 0) delete base.hooks[event];
      else base.hooks[event] = kept;
    }
  }
  if (changed && Object.keys(base.hooks).length === 0) {
    delete base.hooks;
  }

  if (!changed) {
    return { changed: false, json: text };
  }
  const out = `${JSON.stringify(base, null, 2)}\n`;
  return { changed: true, json: out };
}

async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Remove Bluesurf Phase 3 hook entries from user or project hooks.json and delete hook scripts.
 */
export async function removeBluesurfCursorHooks({ home, repoRoot } = {}) {
  const notes = [];
  const targets = [];

  if (home) {
    targets.push({
      hooksJson: path.join(home, ".cursor", "hooks.json"),
      scriptsDir: path.join(home, ".cursor", "hooks", "bluesurf"),
    });
  }
  if (repoRoot) {
    targets.push({
      hooksJson: path.join(repoRoot, ".cursor", "hooks.json"),
      scriptsDir: path.join(repoRoot, ".cursor", "hooks", "bluesurf"),
    });
  }

  for (const { hooksJson, scriptsDir } of targets) {
    if (await fileExists(hooksJson)) {
      const existing = await readFile(hooksJson, "utf8");
      const { changed, json } = stripBluesurfHooksFromConfigJson(existing);
      if (changed) {
        const parsed = JSON.parse(json);
        const onlyVersion =
          Object.keys(parsed).length === 1 && parsed.version === 1 && !parsed.hooks;
        if (onlyVersion) {
          await unlink(hooksJson);
          notes.push(`Removed ${hooksJson} (no hooks left)`);
        } else {
          await writeFile(hooksJson, json);
          notes.push(`Stripped Bluesurf hooks from ${hooksJson}`);
        }
      }
    }
    if (await fileExists(scriptsDir)) {
      await rm(scriptsDir, { recursive: true, force: true });
      notes.push(`Removed ${scriptsDir}`);
    }
  }

  return notes;
}