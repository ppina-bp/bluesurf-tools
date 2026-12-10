import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const skillsRoot = path.join(repoRoot, "skills");

/**
 * Cursor and the skills CLI parse SKILL.md frontmatter as YAML. An unquoted
 * `description: … in any wording: "foo"` value is invalid ("nested mappings").
 */
function assertDescriptionYamlSafe(frontmatter, skillName) {
  const lines = frontmatter.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.startsWith("description:")) continue;
    const rest = line.slice("description:".length).trim();
    if (rest === ">-" || rest === "|-" || rest === "|" || rest === ">") return;
    if (rest.startsWith('"') || rest.startsWith("'")) return;
    if (!rest) {
      assert.ok(
        lines[i + 1]?.startsWith(" "),
        `${skillName}: description block scalar must indent the value`,
      );
      return;
    }
    assert.doesNotMatch(
      rest,
      /:\s/,
      `${skillName}: unquoted description cannot contain ": "; use description: >-`,
    );
    return;
  }
  assert.fail(`${skillName}: missing description in frontmatter`);
}

describe("repo skills SKILL.md frontmatter", () => {
  it("keeps descriptions YAML-safe for Cursor and skills CLI", async () => {
    const entries = await readdir(skillsRoot, { withFileTypes: true });
    for (const entry of entries.filter((d) => d.isDirectory())) {
      const raw = await readFile(path.join(skillsRoot, entry.name, "SKILL.md"), "utf8");
      const match = raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/);
      assert.ok(match, `${entry.name}: missing frontmatter`);
      assertDescriptionYamlSafe(match[1], entry.name);
    }
  });
});