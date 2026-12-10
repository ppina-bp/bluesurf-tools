import { readFile } from "node:fs/promises";

export async function readCommentBody({ message, bodyFile }) {
  if (message?.trim()) {
    return message;
  }
  if (bodyFile) {
    return readFile(bodyFile, "utf8");
  }
  if (!process.stdin.isTTY) {
    const chunks = [];
    for await (const chunk of process.stdin) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks).toString("utf8");
  }
  return null;
}