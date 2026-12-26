import { readScope } from "../read-access.js";
import type { Prisma, PrismaClient } from "../../../../generated/prisma/client.js";
import { AppError } from "../../../utils/app-error.js";
import type { ListRequest } from "./validation.js";

const publicFields = {
  id: true, ref: true, subject: true, status: true, priority: true,
  categoryId: true, version: true, createdAt: true,
} satisfies Prisma.TicketSelect;

export async function listTickets(db: PrismaClient, userId: string, input: ListRequest) {
  const { workspaceId, query } = input;
  const { page, pageSize, q, categoryId, status, priority, teamId, ownerId, unassigned } = query;
  // Membership, count and page must describe the same database snapshot.
  return db.$transaction(async tx => {
    const { scope, customerView } = await readScope(tx, workspaceId, userId, query.view);
    const where: Prisma.TicketWhereInput = { ...scope, categoryId, status, priority };
    if (customerView) {
      if (teamId || ownerId || unassigned !== undefined) {
        throw new AppError(403, "STAFF_FILTER_FORBIDDEN", "Assignment filters require staff access.");
      }
    } else {
      if (teamId) where.teamId = teamId;
      if (unassigned) where.ownerId = null;
      else if (ownerId) where.ownerId = ownerId;
    }
    if (q) {
      const contains = q.replace(/[\\%_]/g, c => "\\" + c);
      where.OR = [
        { ref: { contains, mode: "insensitive" } },
        { subject: { contains, mode: "insensitive" } },
      ];
    }
    const args = {
      where, skip: (page - 1) * pageSize, take: pageSize,
      orderBy: [{ lastActivityAt: "desc" }, { id: "desc" }],
    } satisfies Prisma.TicketFindManyArgs;
    const meta = { page, pageSize, total: await tx.ticket.count({ where }) };
    if (customerView) {
      return { data: await tx.ticket.findMany({ ...args, select: publicFields }), meta };
    }
    const rows = await tx.ticket.findMany({
      ...args,
      select: {
        ...publicFields, lastActivityAt: true, teamId: true,
        owner: { select: { id: true, member: { select: { user: { select: { name: true } } } } } },
        slaTargets: {
          where: { completedAt: null }, orderBy: [{ dueAt: "asc" }, { id: "asc" }],
          take: 1, select: { kind: true, dueAt: true },
        },
      },
    });
    const data = rows.map(({ owner, slaTargets, ...ticket }) => ({
      ...ticket, owner: owner ? { id: owner.id, name: owner.member.user.name } : null,
      nearestPendingDeadline: slaTargets[0] ?? null,
    }));
    return { data, meta };
  }, { isolationLevel: "RepeatableRead" });
}
