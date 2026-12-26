import type { Prisma } from "../../../generated/prisma/client.js";
import { AppError } from "../../utils/app-error.js";

export async function readScope(tx: Prisma.TransactionClient, workspaceId: string,
  userId: string, view?: "customer" | "staff") {
  const member = await tx.member.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: { id: true, active: true, roles: { select: { role: true } } },
  });
  if (!member?.active) throw new AppError(404, "WORKSPACE_NOT_FOUND", "Workspace unavailable.");
  const roles = new Set(member.roles.map(r => r.role));
  const manager = roles.has("MANAGER");
  const staff = manager || roles.has("AGENT");
  const customerView = view === "customer" || (!view && roles.has("CUSTOMER"));
  if (customerView ? !roles.has("CUSTOMER") : !staff) {
    throw new AppError(403, "TICKET_VIEW_FORBIDDEN", "This ticket view is unavailable.");
  }
  const scope: Prisma.TicketWhereInput = { workspaceId };
  if (customerView) scope.requesterId = member.id;
  else if (!manager) {
    scope.team = { active: true, members: { some: { workspaceId, memberId: member.id, active: true } } };
  }
  return { scope, customerView, manager, memberId: member.id };
}
