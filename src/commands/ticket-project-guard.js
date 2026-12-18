import { ticketProjectMismatchMessage } from "../model.js";

export function failIfTicketProjectMismatch(code, projectCode) {
  const message = ticketProjectMismatchMessage(code, projectCode);
  if (!message) return null;
  console.error(message);
  return 1;
}