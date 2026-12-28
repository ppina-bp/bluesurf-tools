import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isSprintSelector, parseSprintSelector } from "../src/sprint-select.js";
import { parseCheckStage } from "../src/ticket-phase-check.js";

describe("sprint select", () => {
  it("parses keywords and numbers", () => {
    assert.equal(parseSprintSelector("current").kind, "current");
    assert.equal(parseSprintSelector("all").kind, "all");
    assert.equal(parseSprintSelector("12").number, 12);
  });

  it("detects selector tokens", () => {
    assert.equal(isSprintSelector("previous"), true);
    assert.equal(isSprintSelector("note"), false);
  });
});

describe("parseCheckStage", () => {
  it("maps aliases to acceptance", () => {
    assert.equal(parseCheckStage("functional-test"), "acceptance");
    assert.equal(parseCheckStage("test"), "acceptance");
    assert.equal(parseCheckStage("deliver"), "deliver");
  });
});