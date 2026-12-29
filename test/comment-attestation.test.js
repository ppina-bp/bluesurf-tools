import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { writeCommentPublishedAttestation, readCommentPublishedAttestation } from "../src/comment-attestation.js";
import { readFile, access } from "node:fs/promises";

describe("comment attestation", () => {
  let tmp;

  beforeEach(async () => {
    tmp = await mkdtemp(path.join(os.tmpdir(), "bs-attest-"));
  });

  afterEach(async () => {
    await rm(tmp, { recursive: true, force: true });
  });

  it("writes comment-published.json under latest validation run", async () => {
    const validationDir = path.join(tmp, "validation");
    await mkdir(path.join(validationDir, "2025-12-01T00-00-00Z"), { recursive: true });
    await writeFile(path.join(validationDir, "latest-run.txt"), "2025-12-01T00-00-00Z\n", "utf8");
    const vault = {
      validationDir: () => validationDir,
    };
    const out = await writeCommentPublishedAttestation({
      vault,
      code: "PRY-1",
      plan: { excerpt: "hi", attachmentNames: [] },
    });
    assert.ok(out?.endsWith("comment-published.json"));
    const raw = JSON.parse(await readFile(out, "utf8"));
    assert.equal(raw.code, "PRY-1");
    assert.equal(raw.excerpt, "hi");
  });

  it("readCommentPublishedAttestation finds file", async () => {
    const runDir = path.join(tmp, "run");
    await mkdir(runDir, { recursive: true });
    await writeFile(
      path.join(runDir, "comment-published.json"),
      JSON.stringify({ schema_version: 1 }),
      "utf8",
    );
    const found = await readCommentPublishedAttestation(
      { validation_run_dir: runDir },
      { readFile, access },
    );
    assert.equal(found.found, true);
  });
});