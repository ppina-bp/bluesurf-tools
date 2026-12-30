import { parseCommonArgs } from "../argv.js";
import { loadRuntimeContext } from "../runtime-context.js";
import { exportTicket } from "../export-ticket.js";
import { createSessionClient } from "../session.js";
import { parseTicketKey } from "../model.js";
import { failIfTicketProjectMismatch } from "./ticket-project-guard.js";
import {
  buildPullError,
  buildPullManifest,
  collectPullWarnings,
  emitPullJson,
} from "../pull-manifest.js";
import { diagnoseTypesFromConfig } from "../ticket-diagnose.js";
import { buildTicketPathsBundle } from "../workstore-paths.js";

const VALIDATION_WARNING =
  "validation/ already exists under this ticket; re-pull updated the note/attachments but left validation artifacts in place.";

const PLAN_STALE_WARNING =
  "plan.md already exists under this ticket; re-pull updated detail.md — revise plan.md and re-confirm before implement (plan_stale).";

const INVESTIGATION_STALE_WARNING =
  "diagnose-context.md or investigation.md already exists; re-pull refreshed detail.md — revise diagnose artifacts before implement (investigation_stale).";

export async function ticketPullCommand(argv) {
  const { options, positional } = parseCommonArgs(argv);
  const code = positional.find((a) => !a.startsWith("-"));
  if (!code) {
    const message = "Usage: bluesurf ticket <CODE> pull [--cwd path] [--json]";
    if (options.json) emitPullJson(buildPullError(new Error(message)));
    else console.error(message);
    return 1;
  }

  try {
    parseTicketKey(code);
  } catch (error) {
    if (options.json) emitPullJson(buildPullError(error));
    else console.error(error.message);
    return 1;
  }

  let ctx;
  try {
    ctx = await loadRuntimeContext({ cwd: options.cwd, projectCode: options.projectCode });
  } catch (error) {
    if (options.json) emitPullJson(buildPullError(error));
    else console.error(error.message);
    return 1;
  }

  const mismatch = failIfTicketProjectMismatch(code, ctx.projectCode);
  if (mismatch != null) {
    if (options.json) {
      emitPullJson(
        buildPullError(
          new Error(
            `Ticket ${code} does not match Surf project ${ctx.projectCode} from .surf/project.toml.`,
          ),
        ),
      );
    }
    return mismatch;
  }

  const client = await createSessionClient({
    origin: ctx.origin,
    headless: options.headless,
    session: ctx.session,
  });
  try {
    const hadValidation = await ctx.vault.hasValidationDir(code);
    const hadPlan = await ctx.vault.hasPlanFile(code);
    const hadDiagnoseContext = await ctx.vault.hasDiagnoseContextFile(code);
    const hadInvestigation = await ctx.vault.hasInvestigationFile(code);
    const warnings = collectPullWarnings({
      hadValidationDir: hadValidation,
      hadPlanFile: hadPlan,
      hadDiagnoseContextFile: hadDiagnoseContext,
      hadInvestigationFile: hadInvestigation,
    });

    const result = await exportTicket({
      client,
      vault: ctx.vault,
      code,
      downloadAttachments: ctx.config.pull?.download_attachments !== false,
      descriptionFormat: ctx.config.ticket?.description ?? "html",
      bugsDetectedTag: ctx.config.ticket?.bugs_detected_tag ?? "Bugs Detected",
      diagnoseTypes: diagnoseTypesFromConfig(ctx.config),
    });

    const manifestPath = ctx.vault.pullManifestPath(code);
    const manifest = buildPullManifest({
      code,
      projectCode: ctx.projectCode,
      item: result.workItem,
      notePath: result.notePath,
      manifestPath,
      attachmentEntries: result.attachmentEntries,
      config: ctx.config,
      warnings,
      paths: buildTicketPathsBundle({ ctx, code }),
    });
    await ctx.vault.writePullManifest(code, manifest);

    if (hadValidation) console.error(`Warning: ${VALIDATION_WARNING}`);
    if (hadPlan) console.error(`Warning: ${PLAN_STALE_WARNING}`);
    if (warnings.includes("investigation_stale")) console.error(`Warning: ${INVESTIGATION_STALE_WARNING}`);

    if (options.json) {
      emitPullJson(manifest);
    } else {
      console.log(`Wrote ${result.notePath}`);
      console.log(`Wrote ${manifestPath}`);
      if (result.attachments.length === 0) console.log("No attachments.");
      for (const file of result.attachments) console.log(`Wrote ${file}`);
    }
    return 0;
  } catch (error) {
    if (options.json) emitPullJson(buildPullError(error));
    else console.error(error.message ?? String(error));
    return 1;
  } finally {
    await client.close();
  }
}