import { writeFile } from "node:fs/promises";
import path from "node:path";
import { readLatestValidationRunName } from "./workstore-paths.js";

export async function writeCommentPublishedAttestation({ vault, code, plan }) {
  const validationDir = vault.validationDir(code);
  const runName = await readLatestValidationRunName(validationDir);
  if (!runName) return null;
  const runDir = path.join(validationDir, runName);
  const attestationPath = path.join(runDir, "comment-published.json");
  const payload = {
    schema_version: 1,
    code,
    published_at: new Date().toISOString(),
    excerpt: plan.excerpt ?? null,
    attachment_count: plan.attachmentNames?.length ?? 0,
  };
  await writeFile(attestationPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  return attestationPath;
}

export async function readCommentPublishedAttestation(paths, { readFile, access }) {
  const runDir = paths.validation_run_dir;
  if (!runDir) return { found: false };
  const attestationPath = path.join(runDir, "comment-published.json");
  try {
    await access(attestationPath);
    const raw = await readFile(attestationPath, "utf8");
    return { found: true, path: attestationPath, data: JSON.parse(raw) };
  } catch {
    return { found: false, path: attestationPath };
  }
}