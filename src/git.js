import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/** Git repo root for cwd, or null when not inside a worktree. */
export async function detectGitToplevel(cwd) {
  try {
    const { stdout } = await execFileAsync("git", ["rev-parse", "--show-toplevel"], { cwd });
    const top = stdout.trim();
    return top ? path.resolve(top) : null;
  } catch {
    return null;
  }
}