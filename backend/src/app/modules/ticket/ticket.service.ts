import crypto from "node:crypto";
import type { RequestUser } from "../../middleware/checkAuth.js";
import { prisma } from "../../lib/prisma.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { AppError } from "../../utils/app-error.js";
import { Priority, Role, TicketStatus, Visibility } from "../../../generated/prisma/enums.js";
import { attachUploads } from "../attachments/attachment.service.js";

interface CreateTicketInput {
  workspaceId: string;
  subject: string;
  body: string;
  categoryId?: string;
  teamId?: string;
  priority?: Priority;
  attachmentUploadIds: string[];
}

interface PageInput {
  page?: unknown;
  limit?: unknown;
  status?: unknown;
  search?: unknown;
}

function pageNumber(value: unknown, fallback: number, maximum: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) ? Math.min(Math.max(parsed, 1), maximum) : fallback;
}

function queryString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

async function resolveMember(workspaceId: string, userId: string) {
  const member = await prisma.member.findFirst({
    where: { workspaceId, userId, active: true },
  });

  if (!member) {
    throw new AppError(403, "WORKSPACE_ACCESS_DENIED", "You are not an active workspace member.");
  }
  return member;
}

const createTicket = async (user: RequestUser, input: CreateTicketInput) => {
  const member = await resolveMember(input.workspaceId, user.userId);

  const workspace = await prisma.workspace.findUnique({
    where: { id: input.workspaceId },
    include: { defaultTeam: true },
  });
  if (!workspace) {
    throw new AppError(404, "WORKSPACE_NOT_FOUND", "Workspace not found.");
  }

  let categoryId = input.categoryId;
  if (!categoryId) {
    const category = await prisma.category.findFirst({
      where: { workspaceId: input.workspaceId, active: true },
      orderBy: { createdAt: "asc" },
    });
    categoryId = category?.id;
  }

  let teamId = input.teamId;
  if (!teamId && categoryId) {
    const category = await prisma.category.findUnique({
      where: { workspaceId_id: { workspaceId: input.workspaceId, id: categoryId } },
    });
    teamId = category?.routeTeamId ?? workspace.defaultTeamId ?? undefined;
  }
  teamId ??= workspace.defaultTeamId ?? undefined;

  if (!categoryId) {
    throw new AppError(409, "CATEGORY_REQUIRED", "The workspace has no active ticket category.");
  }
  if (!teamId) {
    throw new AppError(409, "TEAM_REQUIRED", "The workspace has no default support team.");
  }

  const [category, team] = await Promise.all([
    prisma.category.findUnique({
      where: { workspaceId_id: { workspaceId: input.workspaceId, id: categoryId } },
    }),
    prisma.team.findUnique({
      where: { workspaceId_id: { workspaceId: input.workspaceId, id: teamId } },
    }),
  ]);

  if (!category?.active) {
    throw new AppError(404, "CATEGORY_NOT_FOUND", "Active category not found.");
  }
  if (!team?.active) {
    throw new AppError(404, "TEAM_NOT_FOUND", "Active team not found.");
  }

  return prisma.$transaction(async (tx) => {
    const updatedWorkspace = await tx.workspace.update({
      where: { id: input.workspaceId },
      data: { ticketCounter: { increment: 1 } },
      select: { ticketCounter: true, slug: true },
    });
    const prefix = updatedWorkspace.slug.toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "");
    const ref = `${prefix || "TICKET"}-${String(updatedWorkspace.ticketCounter).padStart(5, "0")}`;

    const ticket = await tx.ticket.create({
      data: {
        workspaceId: input.workspaceId,
        ref,
        subject: input.subject,
        priority: input.priority ?? Priority.MEDIUM,
        requesterId: member.id,
        teamId,
        categoryId,
      },
      include: {
        team: { select: { id: true, name: true } },
        category: { select: { id: true, name: true } },
        requester: { select: { id: true, user: { select: { id: true, name: true, email: true } } } },
      },
    });

    const message = await tx.message.create({
      data: {
        workspaceId: input.workspaceId,
        ticketId: ticket.id,
        authorId: member.id,
        body: input.body,
        isInitial: true,
        clientMessageId: crypto.randomUUID(),
      },
    });
    await attachUploads(tx, {
      workspaceId: input.workspaceId,
      memberId: member.id,
      messageId: message.id,
      uploadIds: input.attachmentUploadIds,
    });

    await tx.activity.create({
      data: {
        workspaceId: input.workspaceId,
        ticketId: ticket.id,
        action: "TICKET_CREATED",
        actorMemberId: member.id,
        visibility: Visibility.PUBLIC,
        newValue: { status: TicketStatus.OPEN, priority: ticket.priority },
      },
    });

    return ticket;
  });
};

const listTickets = async (user: RequestUser, workspaceId: string, input: PageInput) => {
  const member = await resolveMember(workspaceId, user.userId);
  const page = pageNumber(input.page, 1, Number.MAX_SAFE_INTEGER);
  const limit = pageNumber(input.limit, 10, 100);
  const search = queryString(input.search);
  const statusValue = queryString(input.status);
  const status = Object.values(TicketStatus).find((candidate) => candidate === statusValue);

  const customerOnly = user.role === Role.CUSTOMER;
  const where: Prisma.TicketWhereInput = { workspaceId };
  if (customerOnly) where.requesterId = member.id;
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { subject: { contains: search, mode: "insensitive" } },
      { ref: { contains: search, mode: "insensitive" } },
    ];
  }

  const [tickets, total] = await Promise.all([
    prisma.ticket.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { lastActivityAt: "desc" },
      include: {
        team: { select: { id: true, name: true } },
        category: { select: { id: true, name: true } },
      },
    }),
    prisma.ticket.count({ where }),
  ]);

  return {
    data: tickets,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getTicket = async (user: RequestUser, workspaceId: string, ticketId: string) => {
  const member = await resolveMember(workspaceId, user.userId);
  const ticket = await prisma.ticket.findFirst({
    where: {
      id: ticketId,
      workspaceId,
      ...(user.role === Role.CUSTOMER ? { requesterId: member.id } : {}),
    },
    include: {
      team: { select: { id: true, name: true } },
      category: { select: { id: true, name: true } },
      requester: { select: { id: true, user: { select: { id: true, name: true, email: true } } } },
      owner: { include: { member: { select: { id: true, user: { select: { id: true, name: true, email: true } } } } } },
      messages: {
        where: user.role === Role.CUSTOMER ? { visibility: Visibility.PUBLIC } : undefined,
        orderBy: { createdAt: "asc" },
        include: {
          author: { select: { user: { select: { name: true, role: true } } } },
          attachments: {
            select: { id: true, fileName: true, contentType: true, byteSize: true, createdAt: true },
          },
        },
      },
      activities: {
        where: user.role === Role.CUSTOMER ? { visibility: Visibility.PUBLIC } : undefined,
        orderBy: { createdAt: "asc" },
      },
      feedback: true,
    },
  });

  if (!ticket) {
    throw new AppError(404, "TICKET_NOT_FOUND", "Ticket not found.");
  }
  return ticket;
};

const reopenTicket = async (
  user: RequestUser,
  workspaceId: string,
  ticketId: string,
  reason: string,
) => {
  if (user.role !== Role.CUSTOMER) {
    throw new AppError(403, "REQUESTER_ONLY", "Only the ticket requester can reopen a ticket.");
  }
  const member = await resolveMember(workspaceId, user.userId);

  return prisma.$transaction(async (tx) => {
    const ticket = await tx.ticket.findFirst({
      where: { id: ticketId, workspaceId, requesterId: member.id },
      select: { id: true, status: true, version: true },
    });
    if (!ticket) {
      throw new AppError(404, "TICKET_NOT_FOUND", "Ticket not found.");
    }
    if (ticket.status !== TicketStatus.RESOLVED) {
      throw new AppError(409, "TICKET_NOT_REOPENABLE", "Only resolved tickets can be reopened.");
    }

    const now = new Date();
    const updated = await tx.ticket.updateMany({
      where: {
        id: ticket.id,
        workspaceId,
        requesterId: member.id,
        status: TicketStatus.RESOLVED,
        version: ticket.version,
      },
      data: {
        status: TicketStatus.OPEN,
        version: { increment: 1 },
        lastActivityAt: now,
        closedAt: null,
      },
    });
    if (updated.count !== 1) {
      throw new AppError(409, "TICKET_CHANGED", "The ticket changed. Refresh and try again.");
    }

    await tx.message.create({
      data: {
        workspaceId,
        ticketId: ticket.id,
        authorId: member.id,
        body: reason,
        visibility: Visibility.PUBLIC,
        requestReopen: true,
        clientMessageId: crypto.randomUUID(),
      },
    });
    await tx.activity.create({
      data: {
        workspaceId,
        ticketId: ticket.id,
        actorMemberId: member.id,
        action: "TICKET_REOPENED",
        visibility: Visibility.PUBLIC,
        oldValue: { status: TicketStatus.RESOLVED },
        newValue: { status: TicketStatus.OPEN },
      },
    });

    return { id: ticket.id, status: TicketStatus.OPEN };
  });
};

const updateTicketStatus = async (
  user: RequestUser,
  workspaceId: string,
  ticketId: string,
  status: TicketStatus,
) => {
  await resolveMember(workspaceId, user.userId);
  const existing = await prisma.ticket.findFirst({
    where: { id: ticketId, workspaceId },
    select: { id: true, status: true },
  });
  if (!existing) {
    throw new AppError(404, "TICKET_NOT_FOUND", "Ticket not found.");
  }

  return prisma.$transaction(async (tx) => {
    const ticket = await tx.ticket.update({
      where: { workspaceId_id: { workspaceId, id: ticketId } },
      data: {
        status,
        lastActivityAt: new Date(),
        ...(status === TicketStatus.RESOLVED ? { firstResolvedAt: new Date() } : {}),
        ...(status === TicketStatus.CLOSED ? { closedAt: new Date() } : {}),
      },
    });

    const member = await tx.member.findFirst({
      where: { workspaceId, userId: user.userId, active: true },
    });
    await tx.activity.create({
      data: {
        workspaceId,
        ticketId,
        action: "TICKET_STATUS_CHANGED",
        actorMemberId: member?.id,
        visibility: Visibility.PUBLIC,
        oldValue: { status: existing.status },
        newValue: { status },
      },
    });
    return ticket;
  });
};

export const TicketService = {
  createTicket,
  listTickets,
  getTicket,
  reopenTicket,
  updateTicketStatus,
};
