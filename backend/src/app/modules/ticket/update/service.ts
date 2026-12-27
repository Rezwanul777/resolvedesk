import { publish } from "../../../realtime/events.js";
import { z } from "zod";
import type { Prisma, PrismaClient } from "../../../../generated/prisma/client.js";
import { Priority, TicketStatus } from "../../../../generated/prisma/enums.js";
import { AppError } from "../../../utils/app-error.js";
import { readScope } from "../read-access.js";
import { loadDetail } from "../detail/service.js";

export const updateRequest = z.object({
  workspaceId: z.uuid(), ticketId: z.uuid(),
  body: z.strictObject({
    expectedVersion: z.int().positive().max(2147483647),
    assignment: z.strictObject({ teamId: z.uuid(), ownerId: z.uuid().nullable() }).optional(),
    categoryId: z.uuid().optional(),
    priority: z.enum(Priority).optional(),
    status: z.enum(TicketStatus).optional(),
  }).refine(b => [b.assignment,b.categoryId,b.priority,b.status].filter(Boolean).length === 1,
    "Send exactly one action with expectedVersion."),
});

const transitions: Record<TicketStatus, TicketStatus[]> = {
  OPEN: ["IN_PROGRESS"],
  IN_PROGRESS: ["WAITING_FOR_CUSTOMER","RESOLVED"],
  WAITING_FOR_CUSTOMER: ["IN_PROGRESS"],
  RESOLVED: ["IN_PROGRESS","CLOSED"],
  CLOSED: [],
};
const conflict = () => new AppError(409,"VERSION_CONFLICT","Reload the ticket before editing.");
const forbidden = () => new AppError(403,"UPDATE_FORBIDDEN","This action requires a manager or the assigned agent.");

export async function updateTicket(db: PrismaClient, userId: string, input: z.infer<typeof updateRequest>) {
  const { workspaceId, ticketId, body } = input;
  const { assignment, categoryId, priority, status, expectedVersion } = body;
  const result = await db.$transaction(async tx => {
    const { scope, manager, memberId } = await readScope(tx, workspaceId, userId, "staff");
    const ticket = await tx.ticket.findFirst({
      where: { ...scope, id: ticketId },
      select: { version:true, status:true, firstResolvedAt:true, categoryId:true, priority:true,
        teamId:true, ownerId:true, owner:{ select:{ memberId:true, active:true } } },
    });
    if (!ticket) throw new AppError(404,"TICKET_NOT_FOUND","Ticket unavailable.");
    if (!manager && (!status || !ticket.owner?.active || ticket.owner.memberId !== memberId)) throw forbidden();
    if (ticket.version !== expectedVersion) throw conflict();
    if (ticket.status === "CLOSED") throw new AppError(409,"TICKET_CLOSED","Closed tickets are read-only.");

    const now = new Date();
    const data: Prisma.TicketUncheckedUpdateManyInput = { version:{increment:1}, lastActivityAt:now };
    let action: string;
    let oldValue: Prisma.InputJsonObject;
    let newValue: Prisma.InputJsonObject;
    async function checkOwner(teamId: string, id: string | null) {
      if (!id || !await tx.teamMember.findFirst({
        where: { id, workspaceId, teamId, active:true, team:{active:true},
          member:{active:true,roles:{some:{role:"AGENT"}}} }, select:{id:true},
      })) throw new AppError(409,"OWNER_UNAVAILABLE","Select an active agent from the target team.");
    }
    if (assignment) {
      const {teamId, ownerId} = assignment;
      if (!await tx.team.findFirst({where:{id:teamId,workspaceId,active:true},select:{id:true}}))
        throw new AppError(409,"TEAM_UNAVAILABLE","Select an active workspace team.");
      if (ownerId) await checkOwner(teamId,ownerId);
      data.teamId = teamId;
      data.ownerId = ownerId;
      action = "ASSIGNMENT_CHANGED";
      oldValue = {teamId:ticket.teamId,ownerId:ticket.ownerId};
      newValue = {teamId,ownerId};
    } else if (categoryId) {
      if (!await tx.category.findFirst({where:{id:categoryId,workspaceId,active:true},select:{id:true}}))
        throw new AppError(409,"CATEGORY_UNAVAILABLE","Select an active workspace category.");
      data.categoryId = categoryId;
      action = "CATEGORY_CHANGED";
      oldValue = {categoryId:ticket.categoryId};
      newValue = {categoryId};
    } else if (priority) {
      data.priority = priority;
      action = "PRIORITY_CHANGED";
      oldValue = {priority:ticket.priority};
      newValue = {priority};
    } else {
      if (!status || !transitions[ticket.status].includes(status))
        throw new AppError(409,"INVALID_TRANSITION","This status change is unavailable.");
      if (status === "IN_PROGRESS") await checkOwner(ticket.teamId,ticket.ownerId);
      data.status = status;
      if (status === "RESOLVED" && !ticket.firstResolvedAt) data.firstResolvedAt = now;
      if (status === "CLOSED") data.closedAt = now;
      action = "STATUS_CHANGED";
      oldValue = {status:ticket.status};
      newValue = {status};
    }
    const changed = await tx.ticket.updateMany({
      where:{...scope,workspaceId,id:ticketId,version:expectedVersion}, data,
    });
    if (changed.count !== 1) throw conflict();
    if (status === "RESOLVED" && !ticket.firstResolvedAt) {
      await tx.sLATarget.updateMany({
        where:{workspaceId,ticketId,kind:"RESOLUTION",completedAt:null},data:{completedAt:now},
      });
    }
    await tx.activity.create({ data:{ workspaceId,ticketId,actorMemberId:memberId,action,
      oldValue,newValue,visibility:status ? "PUBLIC" : "INTERNAL" } });
    return loadDetail(tx,{...scope,id:ticketId},false);
  }, {timeout:15000});
  publish(db,{kind:"updated",workspaceId,ticketId,version:result.version,
    status:result.status,publicChange:!!status});
  return result;
}
