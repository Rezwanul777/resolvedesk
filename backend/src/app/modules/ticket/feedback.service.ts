import { Role, TicketStatus } from "../../../generated/prisma/enums.js";
import { prisma } from "../../lib/prisma.js";
import type { Actor as RequestUser } from "../shared/workspace-access.js";
import { AppError } from "../../utils/app-error.js";


interface CreateFeedbackInput {
  stars: number;
  comment?: string;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

const createFeedback = async (
  user: RequestUser,
  ticketId: string,
  input: CreateFeedbackInput,
) => {
  const {workspaceId,memberId}=user;
  if (!user.roles.includes(Role.CUSTOMER)) throw new AppError(403,"REQUESTER_ONLY","Requester only.");
  try {
    return await prisma.$transaction(async (tx) => {
      const [ticket]=await tx.$queryRaw<{id:string;workspaceId:string;status:TicketStatus}[]>`
        SELECT "id","workspaceId","status" FROM "Ticket"
        WHERE "workspaceId"=${workspaceId}::uuid AND "id"=${ticketId}::uuid
        AND "requesterId"=${memberId}::uuid FOR UPDATE`;
      if(!ticket) throw new AppError(404,"TICKET_NOT_FOUND","Ticket unavailable.");
      if(ticket.status!==TicketStatus.RESOLVED && ticket.status!==TicketStatus.CLOSED)
        throw new AppError(409,"FEEDBACK_NOT_ALLOWED","Resolve or close the ticket first.");
      const feedback = await tx.feedback.create({
        data: {
          workspaceId: ticket.workspaceId,
          ticketId: ticket.id,
          requesterMemberId: memberId,
          stars: input.stars,
          comment: input.comment,
        },
      });

      const csat = await tx.workspace.update({
        where: { id: ticket.workspaceId },
        data: {
          csatSum: { increment: input.stars },
          csatCount: { increment: 1 },
        },
        select: { csatSum: true, csatCount: true },
      });
      await tx.workspace.update({
        where: { id: ticket.workspaceId },
        data: { csatAverage: csat.csatSum / csat.csatCount },
      });
      return feedback;
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new AppError(409, "FEEDBACK_EXISTS", "Feedback has already been submitted for this ticket.");
    }
    throw error;
  }
};

export const FeedbackService = { createFeedback };
