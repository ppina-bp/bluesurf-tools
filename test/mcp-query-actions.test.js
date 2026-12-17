import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { runQueryAction } from "../src/mcp/query-actions.js";
import { surfToolError } from "../src/mcp/json-result.js";

describe("runQueryAction", () => {
  it("returns mine groups from injected client", async () => {
    const fakeClient = {
      listMyWorkItems: async () => [
        {
          code: "RLD-1",
          name: "Alpha",
          statusName: "Doing",
          priorityName: "High",
          estimatedHours: 2,
          typeDisplayName: "Task",
          tags: [],
          currentSprintName: "Sprint 5",
        },
      ],
    };
    const data = await runQueryAction(
      "bluesurf_mine",
      {},
      {
        withSurfClient: async (_opts, fn) => fn({ config: {}, projectCode: "RLD" }, fakeClient),
      },
    );
    assert.equal(data.length, 1);
    assert.equal(data[0].sprint, "Sprint 5");
    assert.equal(data[0].items[0].code, "RLD-1");
  });

  it("maps 401 to session_expired payload", () => {
    const result = surfToolError(new Error("Blue Surf session expired on /api/workItem/RLD-1. Run bluesurf login and retry."));
    assert.equal(result.isError, true);
    const payload = JSON.parse(result.content[0].text);
    assert.equal(payload.error, "session_expired");
    assert.equal(payload.action, "bluesurf login");
  });
});