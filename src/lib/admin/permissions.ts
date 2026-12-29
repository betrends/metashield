// What each kind of staff member may do. Used by the server to allow or
// refuse, and by the admin screens to show or hide.

export const SUPPORT_PERMISSIONS = [
  { id: "cases.view", label: "See recovery cases", help: "Open any case and its timeline" },
  { id: "cases.update", label: "Move cases forward", help: "Change a case's stage" },
  { id: "messages.reply", label: "Read and reply to messages", help: "All client conversations" },
  { id: "tickets.manage", label: "Handle support tickets", help: "Contact form and recovery requests" },
  { id: "clients.view", label: "See clients", help: "Names, contact details and packages. View only" },
  { id: "documents.view", label: "Open client documents", help: "IDs and proof sent by clients" },
  { id: "protection.manage", label: "Check protected accounts", help: "Verify accounts and run monthly checks" },
] as const;

export type Permission = (typeof SUPPORT_PERMISSIONS)[number]["id"];

// What a new support user starts with.
export const DEFAULT_SUPPORT_PERMISSIONS: Permission[] = ["cases.view", "messages.reply", "tickets.manage"];

// Agents work on the cases assigned to them (routes narrow these further).
export const AGENT_PERMISSIONS: Permission[] = ["cases.view", "cases.update", "messages.reply", "documents.view"];

export function cleanPermissions(value: unknown): Permission[] {
  if (!Array.isArray(value)) return [];
  const list = SUPPORT_PERMISSIONS.map((p) => p.id).filter((id) => value.includes(id));
  // Moving a case means being able to open it.
  if (list.includes("cases.update") && !list.includes("cases.view")) list.unshift("cases.view");
  return list;
}
