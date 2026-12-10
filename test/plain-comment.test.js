import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { plainTextToCommentHtml } from "../src/plain-comment.js";

describe("plainTextToCommentHtml", () => {
  it("wraps paragraphs in p tags and escapes html", () => {
    assert.equal(
      plainTextToCommentHtml("Line one\n\n<script>"),
      "<p>Line one</p><p>&lt;script&gt;</p>",
    );
  });

  it("rejects empty body", () => {
    assert.throws(() => plainTextToCommentHtml("  \n "), /empty/i);
  });
});