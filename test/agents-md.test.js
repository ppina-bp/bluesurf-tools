import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { auditAgentsMdForPhase3, parseVerifyCommands } from "../src/agents-md.js";

const FILLED = `
## Verify (CI and local gates)
| Check | Local command | CI reference |
| --- | --- | --- |
| Lint | \`pnpm lint\` | ci |

### Verify — fast (per slice)
| Step | Command | When |
| --- | --- | --- |
| Lint | \`pnpm lint\` | every slice |

## Flaky tests
| Policy | Value |
| --- | --- |
| Max local retries on failure | 1 |
| Skip / quarantine | not allowed |

## Functional testing (agents)
| Field | Value |
| Base URL | http://localhost:3000 |
| Health check | curl -sf http://localhost:3000/health |
`;

describe("auditAgentsMdForPhase3", () => {
  it("flags FILL in Verify", () => {
    const audit = auditAgentsMdForPhase3("## Verify (CI and local gates)\n| x | `FILL` |");
    assert.ok(audit.issues.some((l) => /Verify/.test(l)));
  });

  it("warns on missing fast section", () => {
    const audit = auditAgentsMdForPhase3("## Verify (CI and local gates)\n| x | `pnpm lint` |");
    assert.ok(audit.warnings.some((l) => /fast/.test(l)));
  });

  it("passes filled Phase 3 sections", () => {
    const audit = auditAgentsMdForPhase3(FILLED);
    assert.equal(audit.issues.length, 0);
  });
});

describe("parseVerifyCommands", () => {
  it("extracts full and fast commands", () => {
    const parsed = parseVerifyCommands(FILLED);
    assert.ok(parsed.full.includes("pnpm lint"));
    assert.ok(parsed.fast.includes("pnpm lint"));
  });
});