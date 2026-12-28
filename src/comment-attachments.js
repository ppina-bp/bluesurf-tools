import { access, readFile, stat } from "node:fs/promises";
import path from "node:path";

export const MAX_COMMENT_ATTACHMENTS = 10;
export const MAX_COMMENT_ATTACHMENT_BYTES = 25 * 1024 * 1024;

const ALLOWED_EXT = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".webm",
  ".mp4",
]);

const MIME_BY_EXT = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".webm": "video/webm",
  ".mp4": "video/mp4",
};

const SECRET_PATH_RE =
  /(?:^|\/)(?:\.env(?:\.|$)|credentials|secrets|storageState\.json|\.surf-cookies)(?:\/|$)/i;

export function isSecretAttachmentPath(filePath) {
  const normalized = filePath.replace(/\\/g, "/");
  return SECRET_PATH_RE.test(normalized);
}

export function mimeTypeForAttachment(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_BY_EXT[ext] ?? "application/octet-stream";
}

export function assertAllowedExtension(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (!ALLOWED_EXT.has(ext)) {
    throw new Error(
      `Unsupported attachment type ${ext || "(none)"} on ${filePath}. Allowed: ${[...ALLOWED_EXT].join(", ")}`,
    );
  }
}

async function assertReadableFile(absolutePath) {
  if (isSecretAttachmentPath(absolutePath)) {
    throw new Error(`Refusing to attach secret-sensitive path: ${absolutePath}`);
  }
  assertAllowedExtension(absolutePath);
  let info;
  try {
    await access(absolutePath);
    info = await stat(absolutePath);
  } catch {
    throw new Error(`Attachment not found: ${absolutePath}`);
  }
  if (!info.isFile()) {
    throw new Error(`Attachment is not a file: ${absolutePath}`);
  }
  if (info.size > MAX_COMMENT_ATTACHMENT_BYTES) {
    throw new Error(
      `Attachment exceeds ${MAX_COMMENT_ATTACHMENT_BYTES} bytes: ${absolutePath} (${info.size})`,
    );
  }
  return info;
}

/**
 * @param {string[]} rawPaths — absolute or cwd-relative paths
 * @param {{ cwd?: string }} [opts]
 */
export async function resolveCommentAttachments(rawPaths, { cwd = process.cwd() } = {}) {
  const unique = [...new Set(rawPaths.map((p) => p.trim()).filter(Boolean))];
  if (unique.length > MAX_COMMENT_ATTACHMENTS) {
    throw new Error(`At most ${MAX_COMMENT_ATTACHMENTS} attachments (got ${unique.length})`);
  }
  const resolved = [];
  for (const raw of unique) {
    const absolutePath = path.isAbsolute(raw) ? path.normalize(raw) : path.resolve(cwd, raw);
    await assertReadableFile(absolutePath);
    resolved.push(absolutePath);
  }
  return resolved;
}

/**
 * @param {string} dir — validation run folder
 */
export async function attachmentsFromValidationDir(dir) {
  const draftPath = path.join(dir, "surf-comment-draft.md");
  try {
    const text = await readFile(draftPath, "utf8");
    const fromDraft = parseSurfCommentDraft(text).attach_paths ?? [];
    if (fromDraft.length) {
      return resolveCommentAttachments(
        fromDraft.map((p) => (path.isAbsolute(p) ? p : path.join(dir, p))),
        { cwd: dir },
      );
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  return [];
}

/**
 * Minimal YAML front matter for surf-comment-draft.md
 * @returns {{ attach_paths: string[], body: string }}
 */
export function parseSurfCommentDraft(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    return { attach_paths: [], body: text };
  }
  const front = match[1];
  const body = match[2];
  const attach_paths = [];
  let inAttach = false;
  for (const line of front.split(/\r?\n/)) {
    if (/^attach_paths:\s*$/.test(line)) {
      inAttach = true;
      continue;
    }
    if (inAttach && /^\s+-\s+(.+)$/.test(line)) {
      attach_paths.push(line.replace(/^\s+-\s+/, "").trim());
      continue;
    }
    if (inAttach && !/^\s/.test(line)) {
      inAttach = false;
    }
  }
  return { attach_paths, body };
}

export async function loadAttachmentPayloads(absolutePaths) {
  const payloads = [];
  for (const absolutePath of absolutePaths) {
    const buffer = await readFile(absolutePath);
    payloads.push({
      absolutePath,
      name: path.basename(absolutePath),
      mimeType: mimeTypeForAttachment(absolutePath),
      buffer,
    });
  }
  return payloads;
}

/** Multipart `files` field name (override after spike-capture). */
export function commentFileFieldName() {
  return process.env.BLUESURF_COMMENT_FILE_FIELD?.trim() || "files";
}

/**
 * @param {{ comment: string }} jsonFields
 * @param {Awaited<ReturnType<loadAttachmentPayloads>>} payloads
 */
export function buildCommentMultipartFields(jsonFields, payloads) {
  const fieldName = commentFileFieldName();
  const comment = JSON.stringify(jsonFields);
  if (!payloads.length) {
    return { comment };
  }
  // Playwright multipart only accepts string fields or single FilePayload objects per
  // key — not an array of payloads (arrays fall through to readStreamToJson → stream.on).
  // Multiple `files` parts must use FormData.append with the same field name.
  const form = new FormData();
  form.set("comment", comment);
  for (const p of payloads) {
    form.append(fieldName, new File([p.buffer], p.name, { type: p.mimeType }));
  }
  return form;
}