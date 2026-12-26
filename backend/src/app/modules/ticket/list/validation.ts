import { z } from "zod";
import { Priority, TicketStatus } from "../../../../generated/prisma/enums.js";

const positive = z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.int().positive());
export const listRequest = z.object({
  workspaceId: z.uuid(),
  query: z.strictObject({
    q: z.string().trim().max(160).optional(),
    status: z.enum(TicketStatus).optional(),
    priority: z.enum(Priority).optional(),
    categoryId: z.uuid().optional(),
    teamId: z.uuid().optional(),
    ownerId: z.uuid().optional(),
    unassigned: z.enum(["true", "false"]).transform(s => s === "true").optional(),
    page: positive.default(1),
    pageSize: positive.pipe(z.number().max(100)).default(20),
    view: z.enum(["customer", "staff"]).optional(),
  }).refine(q => !(q.ownerId && q.unassigned), {
    message: "Choose ownerId or unassigned=true.", path: ["unassigned"],
  }).refine(q => (q.page - 1) * q.pageSize <= 2147483647, {
    message: "Page offset too large.", path: ["page"],
  }),
});
export type ListRequest = z.infer<typeof listRequest>;
