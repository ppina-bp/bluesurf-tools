import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createClient } from "../src/client.js";

describe("comment and tag client", () => {
  it("plans and publishes a comment via multipart", async () => {
    const calls = [];
    const postMultipart = async (path, fields) => {
      calls.push({ path, fields });
      return { id: "wi-1" };
    };
    const api = createClient({
      request: async (method, path) => {
        if (path === "/api/workItem/RLD-1") {
          return { id: "wi-1", projectId: "proj-1" };
        }
        throw new Error(`unexpected ${method} ${path}`);
      },
      postMultipart,
    });
    const plan = await api.planComment("RLD-1", "Hello\n\nteam");
    assert.equal(plan.html, "<p>Hello</p><p>team</p>");
    await api.publishComment(plan);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].path, "/api/WorkItem/wi-1/comment");
    assert.equal(calls[0].fields.comment, JSON.stringify({ comment: plan.html }));
  });

  it("publishes a comment with file attachments in multipart", async () => {
    const calls = [];
    const postMultipart = async (path, fields) => {
      calls.push({ path, fields });
      return { id: "wi-1" };
    };
    const api = createClient({
      request: async (method, path) => {
        if (path === "/api/workItem/RLD-3") {
          return { id: "wi-1", projectId: "proj-1" };
        }
        throw new Error(`unexpected ${method} ${path}`);
      },
      postMultipart,
    });
    const plan = await api.planComment("RLD-3", "See attach", {
      attachmentPaths: [],
    });
    plan._payloads = [
      {
        absolutePath: "/tmp/a.png",
        name: "a.png",
        mimeType: "image/png",
        buffer: Buffer.from("png"),
      },
    ];
    await api.publishComment(plan);
    assert.ok(calls[0].fields instanceof FormData);
    const file = calls[0].fields.get("files");
    assert.ok(file instanceof File);
    assert.equal(file.name, "a.png");
  });

  it("applies tag changes in remove-then-add order", async () => {
    const calls = [];
    const api = createClient({
      request: async (method, path) => {
        calls.push(`${method} ${path}`);
        if (path === "/api/workItem/RLD-2") {
          return { id: "wi-2", projectId: "proj-1", tags: [{ tagId: "t1", tagName: "Loader" }] };
        }
        if (path === "/api/projectTag?projectId=proj-1") {
          return [
            { id: "t1", name: "Loader" },
            { id: "t2", name: "Bugs Detected" },
          ];
        }
        if (path.includes("/tag/")) return { tags: [] };
        throw new Error(`unexpected ${method} ${path}`);
      },
    });
    const plan = await api.planTagChange("RLD-2", { add: ["Bugs Detected"], remove: ["Loader"] });
    await api.applyTagChanges(plan);
    assert.deepEqual(calls.filter((c) => c.includes("/tag/")), [
      "POST /api/WorkItem/wi-2/tag/t1/false",
      "POST /api/WorkItem/wi-2/tag/t2/true",
    ]);
  });
});