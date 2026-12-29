import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  removeBluesurfCursorHooks,
  stripBluesurfHooksFromConfigJson,
} from "../src/remove-bluesurf-cursor-hooks.js";

describe("stripBluesurfHooksFromConfigJson", () => {
  it("removes bluesurf entries and keeps other hooks", () => {
    const input = JSON.stringify(
      {
        version: 1,
        hooks: {
          stop: [{ command: "./hooks/bluesurf/surf-phase3-stop.mjs" }, { command: "./my-hook.sh" }],
          subagentStop: [
            { command: "./hooks/bluesurf/surf-phase3-gate-stop.mjs", matcher: "surf-phase3-gate" },
          ],
        },
      },
      null,
      2,
    );
    const { changed, json } = stripBluesurfHooksFromConfigJson(input);
    assert.equal(changed, true);
    const parsed = JSON.parse(json);
    assert.deepEqual(parsed.hooks.stop, [{ command: "./my-hook.sh" }]);
    assert.equal(parsed.hooks.subagentStop, undefined);
  });
});

describe("removeBluesurfCursorHooks", () => {
  let home;

  beforeEach(async () => {
    home = await mkdtemp(path.join(os.tmpdir(), "bluesurf-hooks-rm-"));
  });

  afterEach(async () => {
    await rm(home, { recursive: true, force: true });
  });

  it("deletes hooks.json when only bluesurf hooks were registered", async () => {
    const hooksDir = path.join(home, ".cursor", "hooks", "bluesurf");
    await mkdir(hooksDir, { recursive: true });
    await writeFile(
      path.join(home, ".cursor", "hooks.json"),
      `${JSON.stringify(
        {
          version: 1,
          hooks: {
            stop: [{ command: "./hooks/bluesurf/surf-phase3-stop.mjs" }],
          },
        },
        null,
        2,
      )}\n`,
    );
    await writeFile(path.join(hooksDir, "surf-phase3-stop.mjs"), "#!/usr/bin/env node\n");

    const notes = await removeBluesurfCursorHooks({ home });
    assert.match(notes.join("\n"), /Removed .*hooks\.json/);
    await assert.rejects(readFile(path.join(home, ".cursor", "hooks.json"), "utf8"));
    await assert.rejects(readFile(path.join(hooksDir, "surf-phase3-stop.mjs"), "utf8"));
  });
});