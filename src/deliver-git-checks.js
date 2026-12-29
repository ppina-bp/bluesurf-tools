import { execSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parsePrTargetBranch } from "./agents-md.js";
import { readCommentPublishedAttestation } from "./comment-attestation.js";
import { access } from "node:fs/promises";

/** @typedef {{ id: string, status: "ok"|"fail"|"skipped", detail?: string }} CheckItem */

function ghAvailable() {
  try {
    execSync("command -v gh", { stdio: "pipe", shell: true });
    return true;
  } catch {
    return false;
  }
}

/**
 * @returns {CheckItem[]}
 */
export async function runDeliverGitChecks({ repoRoot, ctx, code, paths, agentsMdPath }) {
  const checks = [];
  if (!repoRoot) {
    checks.push({ id: "git_repo", status: "fail", detail: "no implementation repo resolved" });
    return checks;
  }

  try {
    execSync("git rev-parse --git-dir", { cwd: repoRoot, stdio: "pipe" });
    checks.push({ id: "git_repo", status: "ok" });
  } catch {
    checks.push({ id: "git_repo", status: "fail", detail: "not a git repository" });
    return checks;
  }

  try {
    const ahead = execSync(`git rev-list --count @{u}..HEAD 2>/dev/null || echo 0`, {
      cwd: repoRoot,
      encoding: "utf8",
      shell: true,
    }).trim();
    if (ahead === "0") checks.push({ id: "branch_pushed", status: "ok" });
    else checks.push({ id: "branch_pushed", status: "fail", detail: `${ahead} commit(s) ahead of upstream` });
  } catch {
    checks.push({ id: "branch_pushed", status: "fail", detail: "no upstream configured" });
  }

  if (!ghAvailable()) {
    checks.push({
      id: "pr_on_remote",
      status: "skipped",
      detail: "gh not on PATH — install GitHub CLI or verify PR manually",
    });
  } else {
    let base = "origin/dev";
    if (agentsMdPath) {
      try {
        const md = await readFile(agentsMdPath, "utf8");
        const branch = parsePrTargetBranch(md);
        base = branch.includes("/") ? branch : `origin/${branch}`;
      } catch {
        /* default */
      }
    }
    const hasToken = Boolean(process.env.GITHUB_TOKEN?.trim() || process.env.GH_TOKEN?.trim());
    try {
      const out = execSync(`gh pr view --json state,url,baseRefName`, {
        cwd: repoRoot,
        encoding: "utf8",
        stdio: "pipe",
        env: { ...process.env },
      });
      const pr = JSON.parse(out);
      if (pr.state === "OPEN" || pr.state === "MERGED") {
        checks.push({ id: "pr_on_remote", status: "ok", detail: pr.url });
      } else {
        checks.push({ id: "pr_on_remote", status: "fail", detail: `PR state: ${pr.state}` });
      }
      if (!hasToken) {
        checks.push({
          id: "gh_auth",
          status: "skipped",
          detail: "GITHUB_TOKEN not set; gh used local auth",
        });
      } else {
        checks.push({ id: "gh_auth", status: "ok" });
      }
    } catch (error) {
      checks.push({
        id: "pr_on_remote",
        status: "fail",
        detail: `gh pr view failed (${base} expected): ${(error.stderr ?? error.message ?? "").toString().slice(0, 200)}`,
      });
    }
  }

  const onHandoff = ctx.config.ticket?.comment?.on_handoff ?? "ask";
  if (onHandoff === "skip") {
    checks.push({ id: "surf_comment_published", status: "skipped", detail: "ticket.comment.on_handoff=skip" });
  } else {
    const att = await readCommentPublishedAttestation(paths, { readFile, access });
    if (att.found) {
      checks.push({ id: "surf_comment_published", status: "ok", detail: att.path });
    } else if (onHandoff === "publish") {
      checks.push({
        id: "surf_comment_published",
        status: "fail",
        detail: "comment-published.json missing (run ticket CODE comment --yes)",
      });
    } else {
      checks.push({
        id: "surf_comment_published",
        status: "skipped",
        detail: "ask mode — publish or skip via harness",
      });
    }
  }

  return checks;
}

export function checksToIssues(checks) {
  return checks
    .filter((c) => c.status === "fail")
    .map((c) => `${c.id}: ${c.detail ?? "failed"}`);
}

export function checksAllPass(checks) {
  return checks.every((c) => c.status === "ok" || c.status === "skipped");
}