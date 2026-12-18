import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createVault } from "../src/vault.js";
import { exportTicket } from "../src/export-ticket.js";

describe("exportTicket", () => {
  let root;
  let vault;

  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), "bluesurf-export-"));
    vault = createVault({ root, ticketsDir: "RLand/Tickets" });
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it("writes the note and downloaded files for a ticket", async () => {
    const client = {
      async getTicketNote(code) {
        assert.equal(code, "RLD-339");
        return "# RLD-339 — Attachments\n";
      },
      async listWorkItemFiles(code) {
        assert.equal(code, "RLD-339");
        return [
          { id: "file-1", workItemId: "item-1", name: "shot.png" },
          { id: "file-2", workItemId: "item-1", name: "loop.gif" },
        ];
      },
      async downloadWorkItemFile(workItemId, fileId) {
        return Buffer.from(`${workItemId}:${fileId}`);
      },
    };

    const result = await exportTicket({ client, vault, code: "RLD-339" });
    assert.equal(result.notePath, path.join(root, "RLand/Tickets/RLD-339/detail.md"));
    assert.equal(await readFile(result.notePath, "utf8"), "# RLD-339 — Attachments\n");
    assert.deepEqual(
      result.attachments.map((file) => path.basename(file)),
      ["shot.png", "loop.gif"],
    );
    assert.equal(await readFile(result.attachments[0], "utf8"), "item-1:file-1");
  });

  it("writes the note before downloading attachments", async () => {
    const order = [];
    const client = {
      async getTicketNote() {
        return "# note\n";
      },
      async listWorkItemFiles() {
        order.push("list");
        return [{ id: "f1", workItemId: "i1", name: "a.txt" }];
      },
      async downloadWorkItemFile() {
        order.push("download");
        return Buffer.from("x");
      },
    };
    const writeNote = vault.writeNote.bind(vault);
    vault.writeNote = async (...args) => {
      order.push("note");
      return writeNote(...args);
    };

    await exportTicket({ client, vault, code: "RLD-339" });
    assert.deepEqual(order, ["note", "list", "download"]);
  });

  it("removes stale attachment files on re-pull", async () => {
    const ticketDir = path.join(root, "RLand/Tickets/RLD-339");
    const attachDir = path.join(ticketDir, "attachments");
    await mkdir(attachDir, { recursive: true });
    await writeFile(path.join(attachDir, "orphan.txt"), "old", "utf8");
    await writeFile(path.join(ticketDir, "detail.md"), "old note", "utf8");
    await mkdir(path.join(ticketDir, "validation"), { recursive: true });
    await writeFile(path.join(ticketDir, "validation", "report.md"), "keep", "utf8");

    const client = {
      async getTicketNote() {
        return "# new\n";
      },
      async listWorkItemFiles() {
        return [{ id: "f1", workItemId: "i1", name: "fresh.txt" }];
      },
      async downloadWorkItemFile() {
        return Buffer.from("new");
      },
    };

    await exportTicket({ client, vault, code: "RLD-339" });
    await assert.rejects(readFile(path.join(attachDir, "orphan.txt")));
    assert.equal(await readFile(path.join(attachDir, "fresh.txt"), "utf8"), "new");
    assert.equal(await readFile(path.join(ticketDir, "validation", "report.md"), "utf8"), "keep");
  });
});
