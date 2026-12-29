import { main } from "../src/cli.js";

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("Usage: node scripts/ticket-done.mjs <CODE> [--cwd path]");
  process.exitCode = 1;
} else {
  const [code, ...rest] = args;
  process.exitCode = await main(["node", "bluesurf", "ticket", code, "done", ...rest]);
}