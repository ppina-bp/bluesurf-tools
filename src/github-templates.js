import { access, copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { packageRoot } from "./paths.js";

export async function installGithubTemplates(repoRoot) {
  const prTemplate = path.join(packageRoot(), "templates", "github", "PULL_REQUEST_TEMPLATE.md");
  const workflow = path.join(packageRoot(), "templates", "github", "workflows", "surf-pr-gates.yml");
  const destPr = path.join(repoRoot, ".github", "PULL_REQUEST_TEMPLATE.md");
  const destWf = path.join(repoRoot, ".github", "workflows", "surf-pr-gates.yml");
  await mkdir(path.join(repoRoot, ".github", "workflows"), { recursive: true });
  if (!(await exists(destPr))) await copyFile(prTemplate, destPr);
  if (!(await exists(destWf))) await copyFile(workflow, destWf);
}

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}