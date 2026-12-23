import { parseTicketKey, toTicketNote } from "./model.js";

export async function exportTicket({
  client,
  vault,
  code,
  downloadAttachments = true,
  descriptionFormat = "html",
  bugsDetectedTag = "Bugs Detected",
}) {
  parseTicketKey(code);
  const item = await client.getWorkItem(code);
  const files = await client.resolveWorkItemFiles(item.files ?? []);
  const note = toTicketNote({ ...item, files }, { descriptionFormat, bugsDetectedTag });
  const notePath = await vault.writeNote(code, note);
  const attachments = [];
  const attachmentEntries = [];
  if (downloadAttachments) {
    await vault.clearAttachments(code);
    for (const file of files) {
      const bytes = await client.downloadWorkItemFile(file.workItemId, file.id);
      const filePath = await vault.writeAttachment(code, file.name, bytes);
      attachments.push(filePath);
      attachmentEntries.push({ path: filePath, name: file.name });
    }
  }
  return { notePath, attachments, attachmentEntries, workItem: item };
}