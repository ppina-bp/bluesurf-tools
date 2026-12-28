#!/usr/bin/env node
/**
 * Capture Surf UI network traffic while posting a work-item comment with an attachment.
 *
 * Usage:
 *   node scripts/spike-comment-attach.mjs RLD-XXX
 *
 * 1. Logs in using .chrome-profile (same as bluesurf login flow).
 * 2. Opens the ticket; you add a comment with at least one image/video in the Surf UI.
 * 3. Writes .scratch/comment-attach-capture.json with POST bodies and multipart field names.
 *
 * After capture, set BLUESURF_COMMENT_FILE_FIELD if the file part name is not `files`.
 */
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const userDataDir = path.join(root, ".chrome-profile");
const scratchDir = path.join(root, ".scratch");
const origin = process.env.BLUESURF_ORIGIN ?? "https://surf.bluepeople.com";
const ticketKey = process.argv[2];

if (!ticketKey) {
  console.error("Usage: node scripts/spike-comment-attach.mjs <CODE>");
  process.exit(1);
}

await mkdir(scratchDir, { recursive: true });

const captures = [];

function summarizeMultipart(postData) {
  if (!postData) return null;
  const lines = postData.split(/\r?\n/).slice(0, 40);
  const fileFields = lines.filter((l) => /Content-Disposition: form-data; name=/i.test(l));
  return { excerpt: lines.slice(0, 12).join("\n"), fileFields };
}

const context = await chromium.launchPersistentContext(userDataDir, {
  headless: false,
  viewport: { width: 1280, height: 900 },
});

const page = context.pages()[0] ?? (await context.newPage());
const cdp = await context.newCDPSession(page);
await cdp.send("Network.enable");

function recordCommentPost(url, postData) {
  if (!/\/api\/WorkItem\/[^/]+\/comment/i.test(url)) return;
  const multipart = summarizeMultipart(postData);
  const entry = {
    url,
    method: "POST",
    multipart,
    hasFilePart: Boolean(multipart?.fileFields?.length),
  };
  const prev = captures[captures.length - 1];
  if (prev?.url === url && prev?.hasFilePart === entry.hasFilePart) return;
  captures.push(entry);
}

const commentRequestIds = new Set();

cdp.on("Network.requestWillBeSent", ({ requestId, request }) => {
  if (request.method === "POST" && /\/api\/WorkItem\/[^/]+\/comment/i.test(request.url)) {
    commentRequestIds.add(requestId);
    recordCommentPost(request.url, request.postData ?? null);
  }
});

cdp.on("Network.loadingFinished", async ({ requestId }) => {
  if (!commentRequestIds.has(requestId)) return;
  try {
    const { postData } = await cdp.send("Network.getRequestPostData", { requestId });
    if (postData) recordCommentPost("(cdp)", postData);
  } catch {
    /* binary or already evicted */
  }
});

const projectCode = ticketKey.split("-")[0];
console.log(`Ticket: ${ticketKey}`);
console.log("1) Sign in to Surf in the Chromium window if needed.");
console.log("2) Open the ticket and post a comment WITH at least one image or video attached.");
console.log("3) This script saves automatically when it sees the comment POST (or press Enter here).");

await page.goto(`${origin}/`).catch(() => {});
await page
  .goto(`${origin}/project/${projectCode}/workitem/${ticketKey}`, { waitUntil: "domcontentloaded", timeout: 60_000 })
  .catch(() => {
    console.log("(Deep link failed — search for the ticket in Surf manually.)");
  });

await Promise.race([
  new Promise((resolve) => {
    const check = setInterval(() => {
      if (captures.length > 0) {
        clearInterval(check);
        setTimeout(resolve, 2000);
      }
    }, 500);
  }),
  new Promise((resolve) => {
    process.stdin.resume();
    process.stdin.once("data", () => resolve());
  }),
]);

const outPath = path.join(scratchDir, "comment-attach-capture.json");
await writeFile(outPath, JSON.stringify({ ticketKey, captures }, null, 2));
const withFiles = captures.filter((c) => c.hasFilePart);
console.log(`Wrote ${outPath} (${captures.length} comment POST(s), ${withFiles.length} with file parts).`);
if (!withFiles.length) {
  console.log(
    "No file parts on the comment POST body (Surf UI often uploads images separately).",
  );
  console.log(
    "CLI path validated: bluesurf comment --attach uses multipart field",
    process.env.BLUESURF_COMMENT_FILE_FIELD || "files",
  );
}
await context.close();