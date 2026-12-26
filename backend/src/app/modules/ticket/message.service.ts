import { randomUUID } from "node:crypto";
import { Role, Visibility } from "../../../generated/prisma/enums.js";
import { prisma } from "../../lib/prisma.js";
import type { RequestUser } from "../../middleware/checkAuth.js";
import { AppError } from "../../utils/app-error.js";
import { attachUploads } from "../attachments/attachment.service.js";
import {
  MANAGER_ROLES,
  resolveWorkspaceMember,
  STAFF_ROLES,
} from "../shared/workspace-access.js";

interface CreateMessageInput {
  body: string;
  visibility: Visibility;
  clientMessageId?: string;
  attachmentUploadIds: string[];
  mentionMemberIds: string[];
}

const createMessage = async (
  user: RequestUser,
  workspaceId: string,
  ticketId: string,
  input: CreateMessageInput,
) => {
  const member = await resolveWorkspaceMember(workspaceId, user.userId);
  const ticket = await prisma.ticket.findFirst({
    where: { id: ticketId, workspaceId },
    select: { id: true, ref: true, requesterId: true, teamId: true, ownerId: true },
  });
  if (!ticket) {
    throw new AppError(404, "TICKET_NOT_FOUND", "Ticket not found.");
  }
  if (user.role === Role.CUSTOMER && ticket.requesterId !== member.id) {
    throw new AppError(404, "TICKET_NOT_FOUND", "Ticket not found.");
  }
  if (!STAFF_ROLES.some((role) => role === user.role) && user.role !== Role.CUSTOMER) {
    throw new AppError(403, "TICKET_ACCESS_DENIED", "You cannot add messages to this ticket.");
  }
  if (input.visibility === Visibility.INTERNAL && user.role === Role.CUSTOMER) {
    throw new AppError(403, "INTERNAL_MESSAGE_FORBIDDEN", "Customers cannot create internal messages.");
  }

  if (input.mentionMemberIds.length > 0) {
    const isManager = MANAGER_ROLES.some((role) => role === user.role);
    if (!isManager) {
      const assignment = ticket.ownerId
        ? await prisma.teamMember.findFirst({
            where: {
              id: ticket.ownerId,
              workspaceId,
              teamId: ticket.teamId,
              memberId: member.id,
              active: true,
            },
            select: { id: true },
          })
        : null;
      if (!assignment) {
        throw new AppError(403, "MENTION_AUTHOR_NOT_ASSIGNED", "Only the assigned staff member or a manager can mention teammates.");
      }
    }

    const recipients = await prisma.member.findMany({
      where: {
        workspaceId,
        id: { in: input.mentionMemberIds },
        active: true,
        user: { role: { in: [...STAFF_ROLES] }, status: "ACTIVE" },
      },
      select: {
        id: true,
        user: { select: { role: true } },
        teamMemberships: {
          where: { teamId: ticket.teamId, active: true },
          select: { id: true },
        },
      },
    });
    const eligibleRecipients = recipients.filter(
      (recipient) =>
        MANAGER_ROLES.some((role) => role === recipient.user.role) ||
        recipient.teamMemberships.length > 0,
    );
    if (eligibleRecipients.length !== input.mentionMemberIds.length) {
      throw new AppError(403, "MENTION_RECIPIENT_INVALID", "Every mention recipient must be eligible staff with access to this ticket.");
    }
  }

  return prisma.$transaction(async (tx) => {
    const message = await tx.message.create({
      data: {
        workspaceId,
        ticketId,
        authorId: member.id,
        body: input.body,
        visibility: input.visibility,
        clientMessageId: input.clientMessageId ?? randomUUID(),
      },
      select: { id: true },
    });

    await attachUploads(tx, {
      workspaceId,
      memberId: member.id,
      messageId: message.id,
      uploadIds: input.attachmentUploadIds,
    });

    for (const recipientId of input.mentionMemberIds) {
      const mention = await tx.mention.create({
        data: { workspaceId, messageId: message.id, memberId: recipientId },
        select: { id: true },
      });
      await tx.notification.create({
        data: { workspaceId, memberId: recipientId, mentionId: mention.id },
      });
    }

    await tx.ticket.update({
      where: { workspaceId_id: { workspaceId, id: ticketId } },
      data: { lastActivityAt: new Date() },
    });

    return tx.message.findUniqueOrThrow({
      where: { id: message.id },
      include: {
        attachments: {
          select: { id: true, fileName: true, contentType: true, byteSize: true, createdAt: true },
        },
        mentions: { select: { memberId: true } },
      },
    });
  });
};

export const MessageService = { createMessage };
