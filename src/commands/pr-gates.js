import { runPrGates } from "../pr-gates.js";

export async function prGatesCommand(argv) {
  let cwd = process.cwd();
  let baseRef = "origin/dev";
  let mode = "full";
  let skipVerify = false;
  let json = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--cwd" && argv[i + 1]) {
      cwd = argv[++i];
    } else if (arg === "--base" || arg === "--base-ref") {
      baseRef = argv[++i];
    } else if (arg === "--mode" && argv[i + 1]) {
      mode = argv[++i];
    } else if (arg === "--skip-verify") {
      skipVerify = true;
    } else if (arg === "--json") {
      json = true;
    } else if (arg === "--help" || arg === "-h") {
      console.log(`Usage: bluesurf pr-gates [--cwd path] [--base origin/dev] [--mode full|fast] [--skip-verify] [--json]
`);
      return 0;
    }
  }

  const report = await runPrGates({ cwd, baseRef, mode, skipVerify });
  const payload = {
    schema_version: 1,
    ok: report.issues.length === 0,
    checks: { ok: report.ok, issues: report.issues, warnings: report.warnings },
  };

  if (json) {
    console.log(JSON.stringify(payload, null, 2));
  } else {
    for (const line of report.ok) console.log(`ok: ${line}`);
    for (const line of report.warnings) console.warn(`warn: ${line}`);
    for (const line of report.issues) console.error(`issue: ${line}`);
  }

  return payload.ok ? 0 : 1;
}