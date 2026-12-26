import { z } from "zod";
import type { Prisma, PrismaClient } from "../../../../generated/prisma/client.js";
import { TicketStatus } from "../../../../generated/prisma/enums.js";
import { AppError } from "../../../utils/app-error.js";
import { readScope } from "../read-access.js";

export const activityRequest = z.object({
  workspaceId: z.uuid(),
  ticketId: z.uuid(),
  query: z.strictObject({
    view: z.enum(["customer", "staff"]).optional(),
    cursor: z.uuid().optional(),
    limit: z.string().regex(/^[1-9]\d{0,2}$/).transform(Number).pipe(z.int().max(100)).default(20),
  }),
});

// Strip additional JSON keys from historical events in the customer view.
const statusValue = z.object({ status: z.enum(TicketStatus) });
function publicValue(value: Prisma.JsonValue) {
  const parsed = statusValue.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export async function listActivity(db: PrismaClient, userId: string, input: z.infer<typeof activityRequest>) {
  const { workspaceId, ticketId, query: { cursor, limit, view } } = input;
  return db.$transaction(async tx => {
    const { scope, customerView } = await readScope(tx, workspaceId, userId, view);
    const ticket = await tx.ticket.findFirst({ where: { ...scope, id: ticketId }, select: { id: true } });
    if (!ticket) throw new AppError(404, "TICKET_NOT_FOUND", "Ticket unavailable.");

    const where: Prisma.ActivityWhereInput = { workspaceId, ticketId };
    if (customerView) {
      where.visibility = "PUBLIC";
      where.action = { in: ["TICKET_CREATED", "STATUS_CHANGED"] };
    }
    if (cursor) {
      const anchor = await tx.activity.findFirst({ where: { ...where, id: cursor }, select: { id: true } });
      if (!anchor) throw new AppError(400, "INVALID_CURSOR", "Use a cursor from this ticket and view.");
    }
    const rows = await tx.activity.findMany({
      where, take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true, action: true, createdAt: true, oldValue: true, newValue: true,
        actorMemberId: !customerView, visibility: !customerView,
      },
    });
    const page = rows.slice(0, limit);
    const nextCursor = rows.length > limit ? page[limit - 1]!.id : null;
    const data = customerView ? page.map(({id, action, createdAt, oldValue, newValue}) => ({
      id, action, createdAt, oldValue: publicValue(oldValue), newValue: publicValue(newValue),
    })) : page;
    return { data, meta: { nextCursor } };
  }, { isolationLevel: "RepeatableRead" });
}
