import { access, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseTicketKey } from "./model.js";

export function safeFileName(name) {
  const trimmed = String(name ?? "").trim() || "attachment";
  return trimmed.replace(/[/\\]/g, "-").replace(/^\.+$/, "attachment");
}

export function createVault({
  root,
  ticketsDir = "Proyect/Tickets",
  sprintsDir = "Proyect/Sprints",
} = {}) {
  if (!root) {
    throw new Error("createVault requires a vault root");
  }

  function ticketsRoot() {
    return path.join(root, ticketsDir);
  }

  function ticketDir(code) {
    parseTicketKey(code);
    return path.join(ticketsRoot(), code);
  }

  function notePath(code) {
    return path.join(ticketDir(code), "detail.md");
  }

  function attachmentDir(code) {
    return path.join(ticketDir(code), "attachments");
  }

  function validationDir(code) {
    return path.join(ticketDir(code), "validation");
  }

  function pullManifestPath(code) {
    return path.join(ticketDir(code), "pull.json");
  }

  function planPath(code) {
    return path.join(ticketDir(code), "plan.md");
  }

  function implementationLogPath(code) {
    return path.join(ticketDir(code), "implementation-log.md");
  }

  function diagnoseContextPath(code) {
    return path.join(ticketDir(code), "diagnose-context.md");
  }

  function investigationPath(code) {
    return path.join(ticketDir(code), "investigation.md");
  }

  function diagnoseOutcomePath(code) {
    return path.join(ticketDir(code), "diagnose-outcome.json");
  }

  return {
    ticketsDir,
    ticketDir,
    notePath,
    attachmentDir,
    async writeNote(code, markdown) {
      const dest = notePath(code);
      await mkdir(path.dirname(dest), { recursive: true });
      await writeFile(dest, markdown);
      return dest;
    },
    async writeAttachment(code, name, bytes) {
      const dest = path.join(attachmentDir(code), safeFileName(name));
      await mkdir(path.dirname(dest), { recursive: true });
      await writeFile(dest, bytes);
      return dest;
    },
    async clearAttachments(code) {
      await rm(attachmentDir(code), { recursive: true, force: true });
    },
    validationDir,
    pullManifestPath,
    planPath,
    implementationLogPath,
    diagnoseContextPath,
    investigationPath,
    diagnoseOutcomePath,
    async hasPlanFile(code) {
      try {
        await access(planPath(code));
        return true;
      } catch (error) {
        if (error.code === "ENOENT") return false;
        throw error;
      }
    },
    async hasDiagnoseContextFile(code) {
      try {
        await access(diagnoseContextPath(code));
        return true;
      } catch (error) {
        if (error.code === "ENOENT") return false;
        throw error;
      }
    },
    async hasInvestigationFile(code) {
      try {
        await access(investigationPath(code));
        return true;
      } catch (error) {
        if (error.code === "ENOENT") return false;
        throw error;
      }
    },
    async hasValidationDir(code) {
      try {
        await access(validationDir(code));
        return true;
      } catch (error) {
        if (error.code === "ENOENT") return false;
        throw error;
      }
    },
    async writePullManifest(code, manifest) {
      const dest = pullManifestPath(code);
      await mkdir(path.dirname(dest), { recursive: true });
      await writeFile(dest, `${JSON.stringify(manifest)}\n`);
      return dest;
    },
    sprintNotePath(sprintName) {
      const name = String(sprintName ?? "").trim();
      if (!name) {
        throw new Error("Invalid sprint name");
      }
      return path.join(root, sprintsDir, `${name}.md`);
    },
    async findSprintPath(sprintName) {
      if (!sprintName) return null;
      const canonical = this.sprintNotePath(sprintName);
      try {
        await access(canonical);
        return canonical;
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      return null;
    },
    async writeSprint(sprintName, markdown) {
      const dest = (await this.findSprintPath(sprintName)) ?? this.sprintNotePath(sprintName);
      await mkdir(path.dirname(dest), { recursive: true });
      await writeFile(dest, markdown);
      return dest;
    },
    async removeTicket(code) {
      const dir = ticketDir(code);
      const legacyNote = path.join(ticketsRoot(), `${code}.md`);
      await rm(dir, { recursive: true, force: true });
      await rm(legacyNote, { force: true });
      return dir;
    },
  };
}
