import { z } from "zod";
import type { Prisma, PrismaClient } from "../../../../generated/prisma/client.js";
import { AppError } from "../../../utils/app-error.js";
import { readScope } from "../read-access.js";

export const messageRequest = z.object({
  workspaceId: z.uuid(),
  ticketId: z.uuid(),
  query: z.strictObject({
    view: z.enum(["customer", "staff"]).optional(),
    cursor: z.uuid().optional(),
    after: z.uuid().optional(),
    limit: z.string().regex(/^[1-9]\d{0,2}$/).transform(Number).pipe(z.int().max(100)).default(50),
  }).refine(q => !(q.cursor && q.after), "Use cursor or after, never both."),
});

export async function listMessages(db: PrismaClient, userId: string, input: z.infer<typeof messageRequest>) {
  const { workspaceId, ticketId, query: { view, cursor, after, limit } } = input;
  return db.$transaction(async tx => {
    const { scope, customerView } = await readScope(tx, workspaceId, userId, view);
    const ticket = await tx.ticket.findFirst({ where: { ...scope, id: ticketId }, select: { id: true } });
    if (!ticket) throw new AppError(404, "TICKET_NOT_FOUND", "Ticket unavailable.");

    const where: Prisma.MessageWhereInput = { workspaceId, ticketId };
    if (customerView) where.visibility = "PUBLIC";
    const anchor = after ?? cursor;
    if (anchor) {
      const visible = await tx.message.findFirst({ where: { ...where, id: anchor }, select: { id: true } });
      if (!visible) throw new AppError(400, "INVALID_CURSOR", "Use a message ID from this ticket and view.");
    }
    // Read backward for history and forward for reconnect. Always display oldest first.
    const direction = after ? "asc" : "desc";
    const rows = await tx.message.findMany({
      where, take: limit + 1,
      ...(anchor ? { cursor: { id: anchor }, skip: 1 } : {}),
      orderBy: [{ createdAt: direction }, { id: direction }],
      select: {
        id: true, ticketId: true, body: true, visibility: true, isInitial: true, createdAt: true,
        attachments:{select:{id:true,fileName:true,contentType:true,byteSize:true}},
        ...(!customerView?{mentions:{select:{memberId:true}}}:{}),
        author: { select: { user: { select: { name: true } } } },
      },
    });
    const page = rows.slice(0, limit);
    const nextCursor = rows.length > limit ? page[limit - 1]!.id : null;
    if (!after) page.reverse();
    const data = page.map(({ author, ...message }) => ({ ...message, authorName: author.user.name }));
    return { data, meta: { nextCursor } };
  }, { isolationLevel: "RepeatableRead" });
}
