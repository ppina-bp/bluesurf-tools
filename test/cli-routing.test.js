import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { main } from "../src/cli.js";

describe("CLI routing", () => {
  it("rejects removed top-level init alias", async () => {
    let stderr = "";
    const err = console.error;
    console.error = (msg) => {
      stderr += String(msg);
    };
    const code = await main(["node", "bluesurf", "init"]);
    console.error = err;
    assert.equal(code, 1);
    assert.match(stderr, /Unknown command/);
  });

  it("rejects removed top-level mine", async () => {
    let stderr = "";
    const err = console.error;
    console.error = (msg) => {
      stderr += String(msg);
    };
    const code = await main(["node", "bluesurf", "mine"]);
    console.error = err;
    assert.equal(code, 1);
    assert.match(stderr, /Unknown command/);
  });

  it("routes pr-gates --help", async () => {
    let stdout = "";
    const write = process.stdout.write.bind(process.stdout);
    process.stdout.write = (chunk) => {
      stdout += String(chunk);
      return true;
    };
    const code = await main(["node", "bluesurf", "pr-gates", "--help"]);
    process.stdout.write = write;
    assert.equal(code, 0);
    assert.match(stdout, /pr-gates/);
  });

  it("prints repo help with repo --help", async () => {
    let stdout = "";
    const write = process.stdout.write.bind(process.stdout);
    process.stdout.write = (chunk) => {
      stdout += String(chunk);
      return true;
    };
    const code = await main(["node", "bluesurf", "repo", "--help"]);
    process.stdout.write = write;
    assert.equal(code, 0);
    assert.match(stdout, /repo init/);
    assert.match(stdout, /repo doctor/);
  });

  it("requires explicit ticket action", async () => {
    let stderr = "";
    const err = console.error;
    console.error = (msg) => {
      stderr += String(msg);
    };
    const code = await main(["node", "bluesurf", "ticket", "PRY-1"]);
    console.error = err;
    assert.equal(code, 1);
    assert.match(stderr, /Usage: bluesurf ticket/);
  });
});