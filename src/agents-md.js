/**
 * Parse and audit implementation-repo AGENTS.md for Surf Phase 3 readiness.
 */

const FILL = /\bFILL\b/;

export function extractSection(markdown, heading) {
  const re = new RegExp(`^## ${heading}\\s*$([\\s\\S]*?)(?=^## |\\Z)`, "m");
  const match = markdown.match(re);
  return match ? match[1].trim() : "";
}

export function extractSubsection(sectionMarkdown, heading) {
  const re = new RegExp(`^### ${heading}\\s*$([\\s\\S]*?)(?=^### |^## |\\Z)`, "m");
  const match = sectionMarkdown.match(re);
  return match ? match[1].trim() : "";
}

function fastSubsection(verifySection) {
  const idx = verifySection.search(/^### Verify — fast \(per slice\)\s*$/m);
  if (idx === -1) return "";
  const rest = verifySection.slice(idx).replace(/^### Verify — fast \(per slice\)\s*\n?/, "");
  const end = rest.search(/^### |^## /m);
  return (end === -1 ? rest : rest.slice(0, end)).trim();
}

export function auditAgentsMdForPhase3(markdown) {
  const issues = [];
  const warnings = [];

  if (!markdown.trim()) {
    issues.push("AGENTS.md is empty");
    return { issues, warnings };
  }

  const verifySection = extractSection(markdown, "Verify \\(CI and local gates\\)");
  if (!verifySection) {
    issues.push("AGENTS.md missing ## Verify (CI and local gates)");
  } else if (FILL.test(verifySection)) {
    issues.push("AGENTS.md Verify section still contains FILL — fill from bluesurf-tools/templates/AGENTS.md.template");
  }

  const fastSection = fastSubsection(verifySection);
  if (!verifySection || !fastSection) {
    warnings.push("AGENTS.md missing ### Verify — fast (per slice) — surf-phase3-verify will guess lint/typecheck");
  } else if (FILL.test(fastSection)) {
    warnings.push("AGENTS.md Verify — fast (per slice) still contains FILL");
  } else {
    const fastRows = fastSection.split("\n").filter((line) => line.startsWith("|") && !line.includes("---"));
    const dataRows = fastRows.slice(1);
    if (dataRows.length === 0 || dataRows.every((row) => /—|-\s*\|/.test(row) && !/pnpm|npm|yarn|cargo|go test|pytest/.test(row))) {
      warnings.push("AGENTS.md Verify — fast (per slice) has no runnable commands");
    }
  }

  const flakySection = extractSection(markdown, "Flaky tests");
  if (!flakySection) {
    warnings.push("AGENTS.md missing ## Flaky tests");
  } else if (FILL.test(flakySection)) {
    warnings.push("AGENTS.md Flaky tests section still contains FILL");
  }

  const functional = extractSection(markdown, "Functional testing \\(agents\\)");
  if (functional && FILL.test(functional)) {
    issues.push("AGENTS.md Functional testing section still contains FILL");
  }

  const ticketDone = extractSection(markdown, "Ticket done");
  if (ticketDone && FILL.test(ticketDone)) {
    warnings.push("AGENTS.md Ticket done table still contains FILL (blocks `bluesurf ticket <CODE> done` later)");
  }

  return { issues, warnings };
}

/** Extract shell-like commands from backticks in a markdown section. */
export function extractBacktickCommands(section) {
  const commands = [];
  const re = /`([^`\n]+)`/g;
  let match;
  while ((match = re.exec(section))) {
    const cmd = match[1].trim();
    if (!cmd || cmd === "—" || cmd.startsWith("FILL")) continue;
    if (/^e\.g\./.test(cmd)) continue;
    if (/workflow|\.github/.test(cmd) && !/^pnpm|^npm|^yarn|^make/.test(cmd)) continue;
    commands.push(cmd);
  }
  return [...new Set(commands)];
}

export function parseVerifyCommands(markdown) {
  const verifySection = extractSection(markdown, "Verify \\(CI and local gates\\)");
  const fastSection = fastSubsection(verifySection);
  const fullOnly = verifySection.replace(/^### Verify — fast \(per slice\)[\s\S]*/m, "").trim();
  return {
    full: extractBacktickCommands(fullOnly),
    fast: extractBacktickCommands(fastSection),
  };
}

export function parseMonorepoCwd(markdown) {
  const section = extractSection(markdown, "Monorepo \\(if applicable\\)");
  if (!section) return ".";
  const devRow = section.match(/\|\s*Dev & tests run from\s*\|\s*([^|]+)\|/i);
  if (devRow) {
    const val = devRow[1].trim().replace(/^FILL:\s*/, "");
    if (val && val !== "FILL" && val !== "—") return val;
  }
  const appRow = section.match(/\|\s*App \/ package path\s*\|\s*([^|]+)\|/i);
  if (appRow) {
    const val = appRow[1].trim().replace(/^FILL:\s*/, "");
    if (val && val !== "FILL" && val !== "—") return val;
  }
  return ".";
}

export function parsePrTargetBranch(markdown) {
  const rules = extractSection(markdown, "Agent git rules");
  const target = rules.match(/target branch\s+FILL:\s*e\.g\.\s*`([^`]+)`/i)
    || rules.match(/PR target branch FILL:\s*e\.g\.\s*`([^`]+)`/i)
    || markdown.match(/\*\*Pull requests:\*\* target branch FILL:\s*e\.g\.\s*`([^`]+)`/);
  if (target) return target[1].trim();
  const filled = rules.match(/target branch\s+`([^`]+)`/i) || rules.match(/target branch\s+(\S+)/i);
  if (filled && !filled[1].includes("FILL")) return filled[1].replace(/[.;]$/, "");
  return "dev";
}