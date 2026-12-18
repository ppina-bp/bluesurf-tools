import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { resolveProjectContext } from "../src/project-context.js";
import { projectConfigPath } from "../src/paths.js";

const exec = promisify(execFile);

describe("resolveProjectContext", () => {
  let tmp;

  beforeEach(async () => {
    tmp = await mkdtemp(path.join(os.tmpdir(), "bluesurf-ctx-"));
  });

  afterEach(async () => {
    await rm(tmp, { recursive: true, force: true });
  });

  it("requires project.toml at git root, not only in a subdirectory", async () => {
    const repo = path.join(tmp, "repo");
    const nested = path.join(repo, "packages", "app");
    await mkdir(nested, { recursive: true });
    await gitInit(repo);
    await mkdir(path.join(nested, ".surf"), { recursive: true });
    await writeFile(projectConfigPath(nested), 'project_code = "PRY"\n', "utf8");

    const loose = await resolveProjectContext(nested);
    assert.equal(loose.projectRoot, null);
    assert.equal(loose.inGitWorktree, true);

    await assert.rejects(
      () => resolveProjectContext(nested, { requireProjectToml: true }),
      /git repository root/,
    );
  });

  it("uses git root project.toml from a nested cwd", async () => {
    const repo = path.join(tmp, "repo");
    const nested = path.join(repo, "packages", "app");
    await mkdir(nested, { recursive: true });
    await gitInit(repo);
    await mkdir(path.join(repo, ".surf"), { recursive: true });
    await writeFile(projectConfigPath(repo), 'project_code = "PRY"\n', "utf8");

    const ctx = await resolveProjectContext(nested);
    assert.equal(ctx.projectRoot, await realpath(repo));
    assert.equal(ctx.inGitWorktree, true);
  });

  it("walks up when not in git", async () => {
    const root = path.join(tmp, "plain");
    const nested = path.join(root, "sub");
    await mkdir(path.join(root, ".surf"), { recursive: true });
    await mkdir(nested, { recursive: true });
    await writeFile(projectConfigPath(root), 'project_code = "RLD"\n', "utf8");

    const ctx = await resolveProjectContext(nested);
    assert.equal(ctx.projectRoot, root);
    assert.equal(ctx.inGitWorktree, false);
  });
});

async function gitInit(dir) {
  await exec("git", ["init"], { cwd: dir });
}