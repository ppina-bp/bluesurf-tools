import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import {
  buildCommentMultipartFields,
  parseSurfCommentDraft,
  resolveCommentAttachments,
} from "../src/comment-attachments.js";

describe("comment-attachments", () => {
  it("parses surf-comment-draft front matter", () => {
    const parsed = parseSurfCommentDraft(`---
attach_paths:
  - screenshots/01.png
  - recordings/check-01.webm
---
Implementation verified locally.
`);
    assert.deepEqual(parsed.attach_paths, ["screenshots/01.png", "recordings/check-01.webm"]);
    assert.equal(parsed.body.trim(), "Implementation verified locally.");
  });

  it("resolves and rejects secret paths", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "bs-attach-"));
    const ok = path.join(dir, "shot.png");
    await writeFile(ok, Buffer.alloc(8));
    const resolved = await resolveCommentAttachments([ok]);
    assert.deepEqual(resolved, [ok]);
    await assert.rejects(
      () => resolveCommentAttachments([path.join(dir, ".env")]),
      /secret-sensitive/,
    );
  });

  it("builds multipart with file field", () => {
    const fields = buildCommentMultipartFields(
      { comment: "<p>Hi</p>" },
      [{ name: "a.png", mimeType: "image/png", buffer: Buffer.from("x"), absolutePath: "/x/a.png" }],
    );
    assert.ok(fields instanceof FormData);
    assert.equal(fields.get("comment"), JSON.stringify({ comment: "<p>Hi</p>" }));
    const file = fields.get("files");
    assert.ok(file instanceof File);
    assert.equal(file.name, "a.png");
  });

  it("builds multipart with multiple files via FormData", () => {
    const fields = buildCommentMultipartFields(
      { comment: "<p>Hi</p>" },
      [
        { name: "a.png", mimeType: "image/png", buffer: Buffer.from("a"), absolutePath: "/x/a.png" },
        { name: "b.png", mimeType: "image/png", buffer: Buffer.from("b"), absolutePath: "/x/b.png" },
      ],
    );
    assert.ok(fields instanceof FormData);
    const files = fields.getAll("files");
    assert.equal(files.length, 2);
    assert.equal(files[0].name, "a.png");
    assert.equal(files[1].name, "b.png");
  });
});