import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { defaultConfig } from "../src/config/defaults.js";
import { writeTomlFile } from "../src/config/toml.js";
import { formatDoctorReport, runDoctor } from "../src/doctor.js";
import { PROJECT_SETUP_DOCTOR_HINT } from "../src/project-setup-hint.js";

describe("runDoctor", () => {
  let tmp;
  let home;

  beforeEach(async () => {
    process.env.BLUESURF_SKIP_LEGACY_ENV = "1";
    tmp = await mkdtemp(path.join(os.tmpdir(), "bluesurf-doctor-"));
    home = path.join(tmp, "home");
    await mkdir(path.join(home, ".config", "bluesurf"), { recursive: true });
    await mkdir(path.join(home, ".local", "share", "bluesurf", "session"), { recursive: true });
    await writeFile(
      path.join(home, ".local", "share", "bluesurf", "session", "surf-cookies.json"),
      "{}",
      "utf8",
    );
  });

  afterEach(async () => {
    delete process.env.BLUESURF_SKIP_LEGACY_ENV;
    await rm(tmp, { recursive: true, force: true });
  });

  it("requires AGENTS.md when project.toml is present", async () => {
    const repo = path.join(tmp, "repo");
    const vaultRoot = path.join(tmp, "vault", "PRY");
    await mkdir(path.join(repo, ".surf"), { recursive: true });
    await mkdir(vaultRoot, { recursive: true });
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
    await mkdir(path.join(repo, ".bluesurf"), { recursive: true });

    const previous = process.env.BLUESURF_HOME;
    process.env.BLUESURF_HOME = home;
    try {
      const missing = await runDoctor({ cwd: repo, home });
      assert.ok(missing.issues.some((line) => /AGENTS\.md/.test(line)));

      const agentsBody = `## Verify (CI and local gates)
| a | \`pnpm lint\` | ci |
### Verify — fast (per slice)
| Step | Command | When |
| a | \`pnpm lint\` | slice |
## Flaky tests
| Policy | Value |
| Max | 1 |
| Skip | no |
## Functional testing (agents)
| Field | Value |
| Base URL | http://localhost:3000 |
| Health | curl -sf http://localhost:3000/health |
`;
      await writeFile(path.join(repo, "AGENTS.md"), agentsBody, "utf8");
      const ready = await runDoctor({ cwd: repo, home });
      assert.ok(ready.ok.some((line) => /AGENTS\.md/.test(line)));
      assert.equal(ready.issues.length, 0);
    } finally {
      if (previous === undefined) delete process.env.BLUESURF_HOME;
      else process.env.BLUESURF_HOME = previous;
    }
  });

  it("formats JSON reports with schema_version", () => {
    const json = formatDoctorReport({
      ok: ["a"],
      issues: [],
      warnings: ["w"],
      projectRoot: "/repo",
      workstoreRoot: "/ws",
    });
    assert.equal(json.schema_version, 1);
    assert.equal(json.ok, true);
    assert.deepEqual(json.checks.warnings, ["w"]);
    assert.equal(json.project_root, "/repo");
    assert.equal(json.workstore_root, "/ws");
    assert.ok(json.phases.ready);
    assert.ok(json.phases.pull_ready);
    assert.ok(json.phases.plan_ready);
  });

  it("warns when AGENTS.md has FILL in Phase 3 sections", async () => {
    const repo = path.join(tmp, "repo-fill");
    const vaultRoot = path.join(tmp, "vault2", "PRY");
    await mkdir(path.join(repo, ".surf"), { recursive: true });
    await mkdir(vaultRoot, { recursive: true });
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
    await mkdir(path.join(repo, ".bluesurf"), { recursive: true });
    await writeFile(
      path.join(repo, "AGENTS.md"),
      "## Verify (CI and local gates)\n| a | FILL | b |\n\n## Flaky tests\n| x | FILL |\n",
      "utf8",
    );

    const previous = process.env.BLUESURF_HOME;
    process.env.BLUESURF_HOME = home;
    try {
      const report = await runDoctor({ cwd: repo, home });
      assert.ok(report.warnings?.length > 0 || report.issues.some((l) => /FILL|Verify/.test(l)));
      assert.ok(report.warnings.some((l) => l === PROJECT_SETUP_DOCTOR_HINT));
    } finally {
      if (previous === undefined) delete process.env.BLUESURF_HOME;
      else process.env.BLUESURF_HOME = previous;
    }
  });
});