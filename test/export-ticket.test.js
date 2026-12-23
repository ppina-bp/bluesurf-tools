import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createVault } from "../src/vault.js";
import { exportTicket } from "../src/export-ticket.js";

function surfClient(code, { files = [], name = "Attachments" } = {}) {
  const workItemId = "item-1";
  const rawFiles = files.map((file, index) => ({
    id: file.id ?? `file-${index + 1}`,
    workItemId,
    name: file.name,
  }));
  return {
    async getWorkItem(got) {
      assert.equal(got, code);
      return {
        code,
        id: workItemId,
        name,
        statusName: "Development",
        currentSprintName: "Sprint 1",
        tags: [],
        description: "",
        files: rawFiles,
      };
    },
    async resolveWorkItemFiles(files) {
      return files.map((file) => ({ ...file, name: file.name }));
    },
    async downloadWorkItemFile(workItemId, fileId) {
      return Buffer.from(`${workItemId}:${fileId}`);
    },
  };
}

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
    const client = surfClient("RLD-339", {
      files: [{ name: "shot.png" }, { name: "loop.gif" }],
    });

    const result = await exportTicket({ client, vault, code: "RLD-339" });
    assert.equal(result.notePath, path.join(root, "RLand/Tickets/RLD-339/detail.md"));
    assert.match(await readFile(result.notePath, "utf8"), /# RLD-339 — Attachments/);
    assert.deepEqual(
      result.attachments.map((file) => path.basename(file)),
      ["shot.png", "loop.gif"],
    );
    assert.equal(await readFile(result.attachments[0], "utf8"), "item-1:file-1");
  });

  it("writes the note before downloading attachments", async () => {
    const order = [];
    const client = surfClient("RLD-339", { files: [{ id: "f1", name: "a.txt" }] });
    const getWorkItem = client.getWorkItem.bind(client);
    client.getWorkItem = async (...args) => {
      order.push("fetch");
      return getWorkItem(...args);
    };
    const resolveWorkItemFiles = client.resolveWorkItemFiles.bind(client);
    client.resolveWorkItemFiles = async (...args) => {
      order.push("list");
      return resolveWorkItemFiles(...args);
    };
    const downloadWorkItemFile = client.downloadWorkItemFile.bind(client);
    client.downloadWorkItemFile = async (...args) => {
      order.push("download");
      return downloadWorkItemFile(...args);
    };
    const writeNote = vault.writeNote.bind(vault);
    vault.writeNote = async (...args) => {
      order.push("note");
      return writeNote(...args);
    };

    await exportTicket({ client, vault, code: "RLD-339" });
    assert.deepEqual(order, ["fetch", "list", "note", "download"]);
  });

  it("removes stale attachment files on re-pull", async () => {
    const ticketDir = path.join(root, "RLand/Tickets/RLD-339");
    const attachDir = path.join(ticketDir, "attachments");
    await mkdir(attachDir, { recursive: true });
    await writeFile(path.join(attachDir, "orphan.txt"), "old", "utf8");
    await writeFile(path.join(ticketDir, "detail.md"), "old note", "utf8");
    await mkdir(path.join(ticketDir, "validation"), { recursive: true });
    await writeFile(path.join(ticketDir, "validation", "report.md"), "keep", "utf8");

    const client = surfClient("RLD-339", { files: [{ id: "f1", name: "fresh.txt" }] });

    await exportTicket({ client, vault, code: "RLD-339" });
    await assert.rejects(readFile(path.join(attachDir, "orphan.txt")));
    assert.equal(await readFile(path.join(attachDir, "fresh.txt"), "utf8"), "item-1:f1");
    assert.equal(await readFile(path.join(ticketDir, "validation", "report.md"), "utf8"), "keep");
  });
});
