import type { Prisma, PrismaClient } from "../../../../generated/prisma/client.js";
import { AppError } from "../../../utils/app-error.js";
import { readScope } from "../read-access.js";
import { z } from "zod";

export const detailRequest = z.object({
  workspaceId: z.uuid(),
  ticketId: z.uuid(),
  query: z.strictObject({ view: z.enum(["customer", "staff"]).optional() }),
});

export async function ticketDetail(db: PrismaClient, userId: string, input: z.infer<typeof detailRequest>) {
  const { workspaceId, ticketId, query } = input;
  return db.$transaction(async tx => {
    const { scope, customerView } = await readScope(tx, workspaceId, userId, query.view);
    return loadDetail(tx, { ...scope, id: ticketId }, customerView);
  }, { isolationLevel: "RepeatableRead" });
}

export async function loadDetail(tx: Prisma.TransactionClient, where: Prisma.TicketWhereInput, customerView: boolean) {
    const fields = {
      id: true, ref: true, subject: true, status: true, version: true,
      priority: true, requestedUrgency: true, categoryId: true,
      category: { select: { name: true } }, createdAt: true, closedAt: true,
    } as const;
    const missing = new AppError(404, "TICKET_NOT_FOUND", "Ticket unavailable.");
    if (customerView) {
      const ticket = await tx.ticket.findFirst({ where, select: fields });
      if (!ticket) throw missing;
      return ticket;
    }
    const ticket = await tx.ticket.findFirst({
      where,
      select: {
        ...fields, lastActivityAt: true, updatedAt: true, firstResolvedAt: true,
        ownerId: true, requesterId: true, teamId: true, team: { select: { name: true } },
        owner: { select: { id: true, member: { select: { user: { select: { name: true } } } } } },
        slaTargets: {
          orderBy: [{ dueAt: "asc" }, { id: "asc" }],
          select: { kind: true, dueAt: true, completedAt: true },
        },
      },
    });
    if (!ticket) throw missing;
    const { owner, ...rest } = ticket;
    return { ...rest, owner: owner ? { id: owner.id, name: owner.member.user.name } : null };
}
