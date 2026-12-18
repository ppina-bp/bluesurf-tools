import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolveActiveProjectCode } from "../src/config/project-code.js";

describe("resolveActiveProjectCode", () => {
  it("uses the CLI override first when not in git", () => {
    assert.equal(
      resolveActiveProjectCode({
        projectRoot: "/repo",
        projectDoc: { project_code: "PRY" },
        projectCodeOverride: "RLD",
        inGitWorktree: false,
      }),
      "RLD",
    );
  });

  it("rejects --project inside a git worktree", () => {
    assert.throws(
      () =>
        resolveActiveProjectCode({
          projectRoot: "/repo",
          projectDoc: { project_code: "PRY" },
          projectCodeOverride: "RLD",
          inGitWorktree: true,
        }),
      /--project/,
    );
  });

  it("requires project.toml at git root when in a git worktree", () => {
    assert.throws(
      () =>
        resolveActiveProjectCode({
          projectRoot: null,
          inGitWorktree: true,
        }),
      /git repository root/,
    );
  });

  it("requires project.toml inside a repo", () => {
    assert.throws(
      () => resolveActiveProjectCode({ projectRoot: "/repo", projectDoc: null }),
      /project\.toml/,
    );
  });

  it("requires project_code in project.toml", () => {
    assert.throws(
      () => resolveActiveProjectCode({ projectRoot: "/repo", projectDoc: { version: 1 } }),
      /project_code/,
    );
  });

  it("normalizes project_code to uppercase", () => {
    assert.equal(
      resolveActiveProjectCode({ projectRoot: "/repo", projectDoc: { project_code: "pry" } }),
      "PRY",
    );
  });

  it("uses env when not in a repo", () => {
    assert.equal(
      resolveActiveProjectCode({ projectRoot: null, envProject: "PRY" }),
      "PRY",
    );
  });

  it("errors outside a repo without project", () => {
    assert.throws(() => resolveActiveProjectCode({ projectRoot: null }), /--project/);
  });
});