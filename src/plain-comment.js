function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Plain text → Surf comment HTML (one <p> per blank-line paragraph). */
export function plainTextToCommentHtml(text) {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error("Comment body is empty.");
  }
  return trimmed
    .split(/\n\s*\n/)
    .map((block) => {
      const inner = escapeHtml(block.trim()).replace(/\n/g, "<br>");
      return `<p>${inner}</p>`;
    })
    .join("");
}