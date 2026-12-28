import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { defaultConfig } from "../src/config/defaults.js";
import { writeTomlFile } from "../src/config/toml.js";
import { loadRuntimeContext } from "../src/runtime-context.js";
import {
  buildTicketPathsBundle,
  buildWorkstorePathsReport,
} from "../src/workstore-paths.js";
import { buildPullManifest } from "../src/pull-manifest.js";

describe("workstore paths", () => {
  let tmp;
  let home;

  beforeEach(async () => {
    process.env.BLUESURF_SKIP_LEGACY_ENV = "1";
    tmp = await mkdtemp(path.join(os.tmpdir(), "bluesurf-paths-"));
    home = path.join(tmp, "home");
    await mkdir(path.join(home, ".config", "bluesurf"), { recursive: true });
  });

  afterEach(async () => {
    delete process.env.BLUESURF_SKIP_LEGACY_ENV;
    delete process.env.BLUESURF_HOME;
    await rm(tmp, { recursive: true, force: true });
  });

  async function initRepoWorkstore() {
    const repo = path.join(tmp, "repo");
    await mkdir(path.join(repo, ".surf"), { recursive: true });
    await mkdir(path.join(repo, ".bluesurf", "Tickets", "PRY-9"), { recursive: true });
    await writeTomlFile(path.join(home, ".config", "bluesurf", "config.toml"), {
      ...defaultConfig(),
      harnesses: { enabled: [] },
      workstore: {
        kind: "repo",
        root: ".bluesurf",
        layout: { tickets: "Tickets", sprints: "Sprints" },
      },
    });
    await writeTomlFile(path.join(repo, ".surf", "project.toml"), {
      version: 1,
      project_code: "PRY",
      workstore: { kind: "repo", root: ".bluesurf" },
    });
    await writeFile(path.join(repo, ".bluesurf", "Tickets", "PRY-9", "detail.md"), "# ticket", "utf8");
    await writeFile(path.join(repo, ".bluesurf", "Tickets", "PRY-9", "pull.json"), "{}", "utf8");
    process.env.BLUESURF_HOME = home;
    const ctx = await loadRuntimeContext({ cwd: repo, home });
    return { repo, ctx };
  }

  it("buildWorkstorePathsReport without ticket lists workstore layout", async () => {
    const { repo, ctx } = await initRepoWorkstore();
    const report = await buildWorkstorePathsReport({ ctx });
    assert.equal(report.schema_version, 1);
    assert.equal(report.ok, true);
    assert.equal(report.project_code, "PRY");
    assert.equal(report.workstore_kind, "repo");
    assert.ok(report.workstore_root.endsWith(path.join("repo", ".bluesurf")));
    assert.equal(report.implementation_repo, path.resolve(repo));
    assert.equal(report.ticket_dir, undefined);
  });

  it("buildWorkstorePathsReport with ticket includes exists flags", async () => {
    const { ctx } = await initRepoWorkstore();
    const report = await buildWorkstorePathsReport({ ctx, code: "PRY-9" });
    assert.equal(report.detail_exists, true);
    assert.equal(report.pull_exists, true);
    assert.equal(report.plan_exists, false);
    assert.ok(report.ticket_dir.endsWith(path.join("Tickets", "PRY-9")));
  });

  it("buildTicketPathsBundle is embedded in pull manifest", async () => {
    const { repo, ctx } = await initRepoWorkstore();
    const paths = buildTicketPathsBundle({ ctx, code: "PRY-9" });
    assert.equal(paths.implementation_repo, path.resolve(repo));
    assert.ok(paths.plan_path.endsWith("plan.md"));

    const manifest = buildPullManifest({
      code: "PRY-9",
      projectCode: "PRY",
      item: { id: "x", tags: [] },
      notePath: paths.detail_path,
      manifestPath: paths.pull_path,
      attachmentEntries: [],
      config: { ticket: { after_pull: "ask" } },
      paths,
    });
    assert.deepEqual(manifest.paths, paths);
  });
});