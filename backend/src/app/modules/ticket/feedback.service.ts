import { Role, TicketStatus } from "../../../generated/prisma/enums.js";
import { prisma } from "../../lib/prisma.js";
import type { RequestUser } from "../../middleware/checkAuth.js";
import { AppError } from "../../utils/app-error.js";
import { resolveWorkspaceMember } from "../shared/workspace-access.js";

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
  if (user.role !== Role.CUSTOMER) {
    throw new AppError(403, "REQUESTER_ONLY", "Only the ticket requester can leave feedback.");
  }

  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    select: { id: true, workspaceId: true, requesterId: true, status: true },
  });
  if (!ticket) {
    throw new AppError(404, "TICKET_NOT_FOUND", "Ticket not found.");
  }
  const member = await resolveWorkspaceMember(ticket.workspaceId, user.userId);
  if (ticket.requesterId !== member.id) {
    throw new AppError(404, "TICKET_NOT_FOUND", "Ticket not found.");
  }
  if (ticket.status !== TicketStatus.RESOLVED && ticket.status !== TicketStatus.CLOSED) {
    throw new AppError(409, "FEEDBACK_NOT_ALLOWED", "Feedback is available after a ticket is resolved or closed.");
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const feedback = await tx.feedback.create({
        data: {
          workspaceId: ticket.workspaceId,
          ticketId: ticket.id,
          requesterMemberId: member.id,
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
