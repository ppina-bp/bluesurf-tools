/** One-line stderr hint for deprecated top-level commands (aliases_first). */
export function deprecate(toCanonical, fromLabel) {
  console.error(`(deprecated) ${fromLabel} — use: ${toCanonical}`);
}