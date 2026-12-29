import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { defaultConfig } from "../src/config/defaults.js";
import { writeTomlFile } from "../src/config/toml.js";
import { ticketReadCommand } from "../src/commands/ticket-read.js";

describe("ticketReadCommand", () => {
  let tmp;
  let home;
  let repo;
  let stdout;

  beforeEach(async () => {
    process.env.BLUESURF_SKIP_LEGACY_ENV = "1";
    tmp = await mkdtemp(path.join(os.tmpdir(), "bluesurf-read-"));
    home = path.join(tmp, "home");
    repo = path.join(tmp, "repo");
    await mkdir(path.join(home, ".config", "bluesurf"), { recursive: true });
    await mkdir(path.join(repo, ".surf"), { recursive: true });
    await mkdir(path.join(repo, ".bluesurf", "Tickets", "PRY-1"), { recursive: true });
    await writeTomlFile(path.join(home, ".config", "bluesurf", "config.toml"), {
      ...defaultConfig(),
      harnesses: { enabled: [] },
      workstore: { kind: "repo", root: ".bluesurf", layout: { tickets: "Tickets", sprints: "Sprints" } },
    });
    await writeTomlFile(path.join(repo, ".surf", "project.toml"), {
      version: 1,
      project_code: "PRY",
      workstore: { kind: "repo", root: ".bluesurf" },
    });
    await writeFile(path.join(repo, ".bluesurf", "Tickets", "PRY-1", "detail.md"), "# hello", "utf8");
    process.env.BLUESURF_HOME = home;
    stdout = "";
    const original = process.stdout.write.bind(process.stdout);
    process.stdout.write = (chunk) => {
      stdout += String(chunk);
      return true;
    };
    process.stdout.write.restore = () => {
      process.stdout.write = original;
    };
  });

  afterEach(async () => {
    process.stdout.write.restore?.();
    delete process.env.BLUESURF_SKIP_LEGACY_ENV;
    delete process.env.BLUESURF_HOME;
    await rm(tmp, { recursive: true, force: true });
  });

  it("returns structured pull manifest with --json", async () => {
    const manifest = { schema_version: 1, code: "PRY-1", next_step: "plan" };
    await writeFile(
      path.join(repo, ".bluesurf", "Tickets", "PRY-1", "pull.json"),
      `${JSON.stringify(manifest)}\n`,
      "utf8",
    );
    let jsonOut = "";
    const original = process.stdout.write.bind(process.stdout);
    process.stdout.write = (chunk) => {
      jsonOut += String(chunk);
      return true;
    };
    const code = await ticketReadCommand(["PRY-1", "pull", "--cwd", repo, "--json"]);
    process.stdout.write = original;
    assert.equal(code, 0);
    const payload = JSON.parse(jsonOut);
    assert.equal(payload.ok, true);
    assert.deepEqual(payload.manifest, manifest);
  });

  it("prints detail.md to stdout", async () => {
    const code = await ticketReadCommand(["PRY-1", "detail", "--cwd", repo]);
    assert.equal(code, 0);
    assert.equal(stdout, "# hello\n");
  });

  it("returns json error when plan.md is missing", async () => {
    let jsonOut = "";
    const original = process.stdout.write.bind(process.stdout);
    process.stdout.write = (chunk) => {
      jsonOut += String(chunk);
      return true;
    };
    const code = await ticketReadCommand(["PRY-1", "plan", "--cwd", repo, "--json"]);
    process.stdout.write = original;
    assert.equal(code, 1);
    const payload = JSON.parse(jsonOut);
    assert.equal(payload.ok, false);
    assert.match(payload.error, /not found/);
    assert.ok(payload.path.endsWith("plan.md"));
  });
});