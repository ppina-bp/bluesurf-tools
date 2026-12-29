import { parseCommonArgs } from "../argv.js";
import { loadRuntimeContext } from "../runtime-context.js";
import { parseTicketKey } from "../model.js";
import { failIfTicketProjectMismatch } from "./ticket-project-guard.js";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { readCommentBody as readCommentBodyRaw } from "../read-body.js";
import { createSessionClient } from "../session.js";
import {
  attachmentsFromValidationDir,
  parseSurfCommentDraft,
  resolveCommentAttachments,
} from "../comment-attachments.js";
import { writeCommentPublishedAttestation } from "../comment-attestation.js";

function parseCommentArgv(argv) {
  const { options, positional } = parseCommonArgs(argv);
  let bodyFile;
  let attachValidationDir;
  const attachPaths = [];
  const rest = [];
  for (let i = 0; i < positional.length; i++) {
    const arg = positional[i];
    if (arg === "--body-file" && positional[i + 1]) {
      bodyFile = positional[++i];
      continue;
    }
    if (arg === "--attach" && positional[i + 1]) {
      attachPaths.push(positional[++i]);
      continue;
    }
    if (arg === "--attach-validation-dir" && positional[i + 1]) {
      attachValidationDir = positional[++i];
      continue;
    }
    rest.push(arg);
  }
  const [code, ...messageParts] = rest;
  return { options, code, message: messageParts.join(" "), bodyFile, attachPaths, attachValidationDir };
}

async function readCommentBody({ message, bodyFile }) {
  const raw = await readCommentBodyRaw({ message, bodyFile });
  if (!raw) return raw;
  if (bodyFile) {
    const parsed = parseSurfCommentDraft(raw);
    if (parsed.body.trim()) {
      return parsed.body;
    }
  }
  return raw;
}

function planForJson(plan) {
  const { _payloads, ...rest } = plan;
  return rest;
}

async function collectAttachmentPaths({ attachPaths, attachValidationDir, bodyFile, cwd }) {
  const merged = [...attachPaths];
  if (attachValidationDir) {
    merged.push(...(await attachmentsFromValidationDir(attachValidationDir)));
  }
  if (bodyFile) {
    try {
      const text = await readFile(bodyFile, "utf8");
      const draft = parseSurfCommentDraft(text);
      const base = attachValidationDir ?? cwd;
      for (const p of draft.attach_paths ?? []) {
        merged.push(path.isAbsolute(p) ? p : path.join(base, p));
      }
    } catch {
      /* body-only file */
    }
  }
  return resolveCommentAttachments(merged, { cwd });
}

export async function commentCommand(argv) {
  const { options, code, message, bodyFile, attachPaths, attachValidationDir } = parseCommentArgv(argv);
  if (!code) {
    console.error(
      'Usage: bluesurf ticket <CODE> comment ["one-line message"] [--body-file path] [--attach path]… [--attach-validation-dir path] [--yes] [--json]',
    );
    return 1;
  }
  parseTicketKey(code);
  const ctx = await loadRuntimeContext({ cwd: options.cwd, projectCode: options.projectCode });
  const mismatch = failIfTicketProjectMismatch(code, ctx.projectCode);
  if (mismatch != null) return mismatch;
  const plainText = await readCommentBody({ message, bodyFile });
  if (!plainText?.trim()) {
    console.error("Comment body is required (argument, --body-file, or stdin).");
    return 1;
  }
  const cwd = options.cwd ?? process.cwd();
  let attachmentPaths = [];
  try {
    attachmentPaths = await collectAttachmentPaths({
      attachPaths,
      attachValidationDir,
      bodyFile,
      cwd,
    });
  } catch (error) {
    console.error(error.message);
    return 1;
  }
  const client = await createSessionClient({
    origin: ctx.origin,
    headless: options.headless,
    session: ctx.session,
  });
  try {
    const plan = await client.planComment(code, plainText, { attachmentPaths });

    if (!options.yes) {
      if (options.json) {
        console.log(JSON.stringify({ ...planForJson(plan), action: "preview" }, null, 2));
      } else {
        console.log(`Would post comment on ${code}: ${plan.excerpt}`);
        if (plan.attachmentNames?.length) {
          console.log(`Attachments (${plan.attachmentNames.length}): ${plan.attachmentNames.join(", ")}`);
        }
        console.log("Nothing changed. Re-run with --yes to publish.");
      }
      return 0;
    }

    await client.publishComment(plan);
    let attestationPath;
    try {
      attestationPath = await writeCommentPublishedAttestation({
        vault: ctx.vault,
        code,
        plan: planForJson(plan),
      });
    } catch {
      /* validation run may be absent */
    }
    if (options.json) {
      console.log(
        JSON.stringify(
          { ...planForJson(plan), action: "published", attestation_path: attestationPath ?? null },
          null,
          2,
        ),
      );
    } else {
      console.log(`Posted comment on ${code}.`);
      if (attestationPath) console.log(`Wrote ${attestationPath}`);
    }

    try {
      await client.notifyProjectUpdated(plan.projectCode, plan.workItemId);
    } catch (error) {
      if (!options.json) {
        console.log(`(Board refresh notice not sent: ${error.message}. Teammates see it on reload.)`);
      }
    }
    return 0;
  } finally {
    await client.close();
  }
}