import { publish } from "../../realtime/events.js";
import crypto from "node:crypto";
import { Priority, TicketStatus, Role } from "../../../generated/prisma/enums.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { transporter } from "../../lib/nodeMailer.js";
import config from "../../config/index.js";
import { AppError } from "../../utils/app-error.js";
import { assertEmailVerified, type WorkspaceContext } from "./workspace.access.js";

const OTHER_CATEGORY_NAME = "Other";
const DEFAULT_QUEUE_NAME = "Default queue";
const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const OPEN_STATUSES = [
  TicketStatus.OPEN,
  TicketStatus.IN_PROGRESS,
  TicketStatus.WAITING_FOR_CUSTOMER,
];

const DEFAULT_SLA_POLICIES = [
  { priority: Priority.URGENT, replyMinutes: 30, resolveMinutes: 240, warnBeforeMinutes: 15 },
  { priority: Priority.HIGH, replyMinutes: 60, resolveMinutes: 480, warnBeforeMinutes: 30 },
  { priority: Priority.MEDIUM, replyMinutes: 240, resolveMinutes: 1440, warnBeforeMinutes: 60 },
  { priority: Priority.LOW, replyMinutes: 480, resolveMinutes: 2880, warnBeforeMinutes: 120 },
] as const;

const WORKSPACE_SUMMARY_SELECT = {
  id: true,
  name: true,
  slug: true,
  timeZone: true,
  portalEnabled: true,
  createdAt: true,
} satisfies Prisma.WorkspaceSelect;

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}

function appOrigin(): string {
  return process.env.APP_ORIGIN?.trim() || "http://localhost:3000";
}

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function countActiveAdmins(workspaceId: string, excludeMemberId?: string): Promise<number> {
  return prisma.member.count({
    where: {
      workspaceId,
      active: true,
      ...(excludeMemberId ? { id: { not: excludeMemberId } } : {}),
      roles: { some: { role: Role.WORKSPACE_ADMIN } },
    },
  });
}

function toMembership(member: {
  id: string;
  workspaceId: string;
  active: boolean;
  createdAt: Date;
  roles: Array<{ role: Role }>;
}) {
  return {
    memberId: member.id,
    workspaceId: member.workspaceId,
    active: member.active,
    roles: member.roles.map((row) => row.role),
    createdAt: member.createdAt,
  };
}

function toMemberListItem(member: {
  id: string;
  active: boolean;
  createdAt: Date;
  user: { id: string; name: string; email: string };
  roles: Array<{ role: Role }>;
}) {
  return {
    id: member.id,
    active: member.active,
    createdAt: member.createdAt,
    user: member.user,
    roles: member.roles.map((row) => row.role),
  };
}

/**
 * Clears the assignee on open tickets and writes an Activity row per ticket.
 * The acting admin stays the actor so the history keeps a real reference.
 */
async function clearAssignments(
  tx: Prisma.TransactionClient,
  workspaceId: string,
  actorMemberId: string,
  ticketWhere: Prisma.TicketWhereInput,
): Promise<void> {
  const tickets = await tx.ticket.findMany({
    where: {
      workspaceId,
      status: { in: OPEN_STATUSES },
      ownerId: { not: null },
      ...ticketWhere,
    },
    select: { id: true, ownerId: true, version: true },
  });
  if (tickets.length === 0) return;
  for (const ticket of tickets) {
    const updated = await tx.ticket.updateMany({
      where: { workspaceId, id: ticket.id, version: ticket.version, ownerId: ticket.ownerId, status: { in: OPEN_STATUSES } },
      data: { ownerId: null, version: { increment: 1 }, lastActivityAt: new Date() },
    });
    if (updated.count !== 1) {
      throw new AppError(409, "VERSION_CONFLICT", "Ticket changed during revocation. Retry the operation.");
    }
    await tx.activity.create({ data: {
      workspaceId, ticketId: ticket.id, action: "ASSIGNEE_CLEARED", actorMemberId,
      oldValue: { ownerId: ticket.ownerId }, newValue: { ownerId: null }, visibility: "INTERNAL",
    } });
  }
}

async function clearAssignmentsForMember(
  tx: Prisma.TransactionClient,
  workspaceId: string,
  actorMemberId: string,
  memberRecordId: string,
): Promise<void> {
  const teamMembers = await tx.teamMember.findMany({
    where: { workspaceId, memberId: memberRecordId },
    select: { id: true },
  });
  const teamMemberIds = teamMembers.map((row) => row.id);
  if (teamMemberIds.length === 0) return;
  await clearAssignments(tx, workspaceId, actorMemberId, { ownerId: { in: teamMemberIds } });
}

async function fetchMemberWithRoles(workspaceId: string, memberId: string) {
  return prisma.member.findUnique({
    where: { workspaceId_id: { workspaceId, id: memberId } },
    select: {
      id: true,
      active: true,
      createdAt: true,
      user: { select: { id: true, name: true, email: true } },
      roles: { select: { role: true } },
    },
  });
}

export interface CreateWorkspaceInput {
  name: string;
  slug: string;
  timeZone?: string;
}

export async function createWorkspace(userId: string, input: CreateWorkspaceInput) {
  await assertEmailVerified(userId);
  try {
    return await prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.create({
        data: { id: crypto.randomUUID(), name: input.name, slug: input.slug, timeZone: input.timeZone ?? "Asia/Dhaka" },
        select: WORKSPACE_SUMMARY_SELECT,
      });
      const team = await tx.team.create({
        data: { workspaceId: workspace.id, name: DEFAULT_QUEUE_NAME },
      });
      await tx.workspace.update({
        where: { id: workspace.id },
        data: { defaultTeamId: team.id },
      });
      await tx.category.create({
        data: { workspaceId: workspace.id, name: OTHER_CATEGORY_NAME },
      });
      await tx.sLAPolicy.createMany({
        data: DEFAULT_SLA_POLICIES.map((policy) => ({
          workspaceId: workspace.id,
          priority: policy.priority,
          replyMinutes: policy.replyMinutes,
          resolveMinutes: policy.resolveMinutes,
          warnBeforeMinutes: policy.warnBeforeMinutes,
        })),
      });
      await tx.member.create({
        data: {
          workspaceId: workspace.id,
          userId,
          roles: { create: { role: Role.WORKSPACE_ADMIN } },
        },
      });
      return workspace;
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new AppError(409, "SLUG_UNAVAILABLE", "This workspace slug is already in use.");
    }
    throw error;
  }
}

export async function getSettings(workspaceId: string) {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { ...WORKSPACE_SUMMARY_SELECT, defaultTeamId: true },
  });
  if (!workspace) {
    throw new AppError(404, "WORKSPACE_NOT_FOUND", "Workspace not found.");
  }
  const recipients = await prisma.escalationRecipient.findMany({
    where: { workspaceId },
    select: { memberId: true },
    orderBy: { memberId: "asc" },
  });
  return {
    ...workspace,
    escalationMemberIds: recipients.map((row) => row.memberId),
  };
}

export async function updateSettings(
  workspaceId: string,
  input: { name?: string; timeZone?: string; portalEnabled?: boolean },
) {
  const workspace = await prisma.workspace.update({
    where: { id: workspaceId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.timeZone !== undefined ? { timeZone: input.timeZone } : {}),
      ...(input.portalEnabled !== undefined ? { portalEnabled: input.portalEnabled } : {}),
    },
    select: { ...WORKSPACE_SUMMARY_SELECT, defaultTeamId: true },
  });
  const recipients = await prisma.escalationRecipient.findMany({
    where: { workspaceId },
    select: { memberId: true },
    orderBy: { memberId: "asc" },
  });
  return { ...workspace, escalationMemberIds: recipients.map((row) => row.memberId) };
}

export async function setDefaultRouting(workspaceId: string, teamId: string) {
  const team = await prisma.team.findUnique({
    where: { workspaceId_id: { workspaceId, id: teamId } },
    select: { id: true, active: true },
  });
  if (!team) {
    throw new AppError(404, "TEAM_NOT_FOUND", "Team not found in this workspace.");
  }
  if (!team.active) {
    throw new AppError(409, "TEAM_INACTIVE", "The default team must be active.");
  }
  await prisma.workspace.update({
    where: { id: workspaceId },
    data: { defaultTeamId: team.id },
  });
  return { defaultTeamId: team.id };
}

export async function joinWorkspace(userId: string, workspaceId: string) {
  await assertEmailVerified(userId);
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { id: true, portalEnabled: true },
  });
  if (!workspace) {
    throw new AppError(404, "WORKSPACE_NOT_FOUND", "Workspace not found.");
  }
  if (!workspace.portalEnabled) {
    throw new AppError(403, "PORTAL_DISABLED", "This workspace portal is not open for joining.");
  }
  const existing = await prisma.member.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: {
      id: true,
      workspaceId: true,
      active: true,
      createdAt: true,
      roles: { select: { role: true } },
    },
  });
  if (existing?.active) return toMembership(existing);
  if (existing && !existing.active) {
    throw new AppError(
      403,
      "MEMBER_REVOKED",
      "Your membership was revoked. A manager or admin must restore it.",
    );
  }
  const member = await prisma.member.create({
    data: {
      workspaceId,
      userId,
      roles: { create: { role: Role.CUSTOMER } },
    },
    select: {
      id: true,
      workspaceId: true,
      active: true,
      createdAt: true,
      roles: { select: { role: true } },
    },
  });
  return toMembership(member);
}

export async function listMembers(
  workspaceId: string,
  query: { q?: string; role?: Role; page: number; pageSize: number },
) {
  const where: Prisma.MemberWhereInput = { workspaceId };
  if (query.role) where.roles = { some: { role: query.role } };
  if (query.q) {
    where.user = {
      OR: [
        { name: { contains: query.q, mode: "insensitive" } },
        { email: { contains: query.q, mode: "insensitive" } },
      ],
    };
  }
  const [members, total] = await Promise.all([
    prisma.member.findMany({
      where,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        active: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true } },
        roles: { select: { role: true } },
      },
    }),
    prisma.member.count({ where }),
  ]);
  return {
    data: members.map(toMemberListItem),
    meta: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.ceil(total / query.pageSize),
    },
  };
}

export async function replaceMemberRoles(
  ctx: WorkspaceContext,
  memberId: string,
  roles: Role[],
) {
  const target = await prisma.member.findUnique({
    where: { workspaceId_id: { workspaceId: ctx.workspaceId, id: memberId } },
    select: { id: true, active: true, roles: { select: { role: true } } },
  });
  if (!target) {
    throw new AppError(404, "MEMBER_NOT_FOUND", "Member not found in this workspace.");
  }
  const nextRoles = [...new Set(roles)];
  const currentRoles = new Set(target.roles.map((row) => row.role));

  const removesLastAdmin =
    target.active &&
    currentRoles.has(Role.WORKSPACE_ADMIN) &&
    !nextRoles.includes(Role.WORKSPACE_ADMIN);
  if (removesLastAdmin && (await countActiveAdmins(ctx.workspaceId, memberId)) === 0) {
    throw new AppError(
      409,
      "LAST_WORKSPACE_ADMIN",
      "The workspace must keep at least one active workspace admin.",
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.memberRole.deleteMany({ where: { memberId } });
    await tx.memberRole.createMany({
      data: nextRoles.map((role) => ({ workspaceId: ctx.workspaceId, memberId, role })),
    });
    if (currentRoles.has(Role.AGENT) && !nextRoles.includes(Role.AGENT)) {
      await clearAssignmentsForMember(tx, ctx.workspaceId, ctx.memberId, memberId);
    }
  });

  publish(prisma,{kind:"access",workspaceId:ctx.workspaceId});
  const updated = await fetchMemberWithRoles(ctx.workspaceId, memberId);
  if (!updated) {
    throw new AppError(404, "MEMBER_NOT_FOUND", "Member not found in this workspace.");
  }
  return toMemberListItem(updated);
}

export async function setMemberActive(ctx: WorkspaceContext, memberId: string, active: boolean) {
  const target = await fetchMemberWithRoles(ctx.workspaceId, memberId);
  if (!target) {
    throw new AppError(404, "MEMBER_NOT_FOUND", "Member not found in this workspace.");
  }
  if (target.active === active) return toMemberListItem(target);

  if (!active) {
    const isAdmin = target.roles.some((row) => row.role === Role.WORKSPACE_ADMIN);
    if (isAdmin && (await countActiveAdmins(ctx.workspaceId, memberId)) === 0) {
      throw new AppError(
        409,
        "LAST_WORKSPACE_ADMIN",
        "The workspace must keep at least one active workspace admin.",
      );
    }
    await prisma.$transaction(async (tx) => {
      await clearAssignmentsForMember(tx, ctx.workspaceId, ctx.memberId, memberId);
      await tx.member.update({
        where: { workspaceId_id: { workspaceId: ctx.workspaceId, id: memberId } },
        data: { active: false },
      });
    });
  } else {
    await prisma.member.update({
      where: { workspaceId_id: { workspaceId: ctx.workspaceId, id: memberId } },
      data: { active: true },
    });
  }

  publish(prisma,{kind:"access",workspaceId:ctx.workspaceId});
  const updated = await fetchMemberWithRoles(ctx.workspaceId, memberId);
  if (!updated) {
    throw new AppError(404, "MEMBER_NOT_FOUND", "Member not found in this workspace.");
  }
  return toMemberListItem(updated);
}

export async function createInvitation(
  ctx: WorkspaceContext,
  input: { email: string; roles: Role[] },
) {
  const roles = [...new Set(input.roles)];
  const pending = await prisma.invitation.findFirst({
    where: {
      workspaceId: ctx.workspaceId,
      email: input.email,
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    select: { id: true },
  });
  if (pending) {
    throw new AppError(409, "INVITATION_PENDING", "An active invitation already exists for this email.");
  }

  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + INVITATION_TTL_MS);
  const invitation = await prisma.invitation.create({
    data: {
      workspaceId: ctx.workspaceId,
      email: input.email,
      roles,
      tokenDigest: sha256(token),
      expiresAt,
      inviterId: ctx.memberId,
    },
    select: { id: true, email: true, roles: true, expiresAt: true, createdAt: true },
  });

  const workspace = await prisma.workspace.findUniqueOrThrow({
    where: { id: ctx.workspaceId },
    select: { name: true },
  });
  const link = `${appOrigin()}/invitations/accept?token=${encodeURIComponent(token)}`;
  const html = `
    <h1>Invitation to ${escapeHtml(workspace.name)}</h1>
    <p>You have been invited to join ${escapeHtml(workspace.name)} on ResolveDesk.</p>
    <p><a href="${link}">Accept your invitation</a></p>
    <p>This link expires in 7 days and can be used once.</p>
  `;
  // If delivery fails the invitation row stays pending; the admin can retry once a resend route exists.
  await transporter.sendMail({
    from: config.email_sender,
    to: input.email,
    subject: `You are invited to ${workspace.name} on ResolveDesk`,
    html,
  });

  return invitation;
}

export async function acceptInvitation(userId: string, token: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, emailVerified: true },
  });
  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Account not found.");
  }
  if (!user.emailVerified) {
    throw new AppError(403, "EMAIL_NOT_VERIFIED", "Verify your email address before accepting invitations.");
  }
  const invitation = await prisma.invitation.findUnique({
    where: { tokenDigest: sha256(token) },
  });
  if (!invitation) {
    throw new AppError(400, "INVALID_INVITATION_TOKEN", "The invitation link is invalid.");
  }
  if (invitation.consumedAt) {
    throw new AppError(409, "INVITATION_ALREADY_USED", "This invitation was already used.");
  }
  if (invitation.expiresAt.getTime() <= Date.now()) {
    throw new AppError(400, "INVITATION_EXPIRED", "This invitation has expired.");
  }
  if (user.email.trim().toLowerCase() !== invitation.email) {
    throw new AppError(403, "EMAIL_MISMATCH", "This invitation was sent to a different email address.");
  }

  const workspaceId = invitation.workspaceId;
  const member = await prisma.$transaction(async (tx) => {
    const consumed = await tx.invitation.updateMany({
      where: { id: invitation.id, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    if (consumed.count !== 1) {
      throw new AppError(409, "INVITATION_ALREADY_USED", "This invitation was already used.");
    }
    const upserted = await tx.member.upsert({
      where: { workspaceId_userId: { workspaceId, userId } },
      create: {
        workspaceId,
        userId,
        roles: {
          create: invitation.roles.map((role) => ({ role })),
        },
      },
      update: { active: true },
      select: { id: true },
    });
    for (const role of invitation.roles) {
      await tx.memberRole.upsert({
        where: { memberId_role: { memberId: upserted.id, role } },
        create: { workspaceId, memberId: upserted.id, role },
        update: {},
      });
    }
    return tx.member.findUniqueOrThrow({
      where: { workspaceId_id: { workspaceId, id: upserted.id } },
      select: {
        id: true,
        workspaceId: true,
        active: true,
        createdAt: true,
        roles: { select: { role: true } },
      },
    });
  });
  return toMembership(member);
}

export async function listTeams(
  workspaceId: string,
  query: { page: number; pageSize: number },
) {
  const where: Prisma.TeamWhereInput = { workspaceId };
  const [teams, total] = await Promise.all([
    prisma.team.findMany({
      where,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { id: true, name: true, active: true, createdAt: true },
    }),
    prisma.team.count({ where }),
  ]);
  return {
    data: teams,
    meta: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.ceil(total / query.pageSize),
    },
  };
}

export async function createTeam(workspaceId: string, name: string) {
  try {
    return await prisma.team.create({
      data: { workspaceId, name },
      select: { id: true, name: true, active: true, createdAt: true },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new AppError(409, "TEAM_NAME_EXISTS", "A team with this name already exists.");
    }
    throw error;
  }
}

export async function renameTeam(workspaceId: string, teamId: string, name?: string) {
  const team = await prisma.team.findUnique({
    where: { workspaceId_id: { workspaceId, id: teamId } },
    select: { id: true, name: true, active: true, createdAt: true },
  });
  if (!team) {
    throw new AppError(404, "TEAM_NOT_FOUND", "Team not found in this workspace.");
  }
  if (name === undefined) return team;
  try {
    return await prisma.team.update({
      where: { workspaceId_id: { workspaceId, id: teamId } },
      data: { name },
      select: { id: true, name: true, active: true, createdAt: true },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new AppError(409, "TEAM_NAME_EXISTS", "A team with this name already exists.");
    }
    throw error;
  }
}

export async function listTeamMembers(workspaceId: string, teamId: string) {
  const team = await prisma.team.findUnique({
    where: { workspaceId_id: { workspaceId, id: teamId } },
    select: { id: true },
  });
  if (!team) {
    throw new AppError(404, "TEAM_NOT_FOUND", "Team not found in this workspace.");
  }
  const memberships = await prisma.teamMember.findMany({
    where: { workspaceId, teamId },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      teamId: true,
      memberId: true,
      active: true,
      createdAt: true,
      member: {
        select: {
          id: true,
          active: true,
          user: { select: { id: true, name: true, email: true } },
        },
      },
    },
  });
  return memberships;
}

export async function upsertTeamMember(
  workspaceId: string,
  teamId: string,
  memberId: string,
) {
  const team = await prisma.team.findUnique({
    where: { workspaceId_id: { workspaceId, id: teamId } },
    select: { id: true },
  });
  if (!team) {
    throw new AppError(404, "TEAM_NOT_FOUND", "Team not found in this workspace.");
  }
  const member = await prisma.member.findUnique({
    where: { workspaceId_id: { workspaceId, id: memberId } },
    select: { id: true },
  });
  if (!member) {
    throw new AppError(404, "MEMBER_NOT_FOUND", "Member not found in this workspace.");
  }
  return prisma.teamMember.upsert({
    where: { teamId_memberId: { teamId, memberId } },
    create: { workspaceId, teamId, memberId, active: true },
    update: { active: true },
    select: { id: true, teamId: true, memberId: true, active: true, createdAt: true },
  });
}

export async function removeTeamMember(
  ctx: WorkspaceContext,
  teamId: string,
  memberId: string,
): Promise<void> {
  const teamMember = await prisma.teamMember.findUnique({
    where: { teamId_memberId: { teamId, memberId }, workspaceId: ctx.workspaceId },
    select: { id: true },
  });
  if (!teamMember) {
    throw new AppError(404, "TEAM_MEMBER_NOT_FOUND", "Team membership not found.");
  }
  await prisma.$transaction(async (tx) => {
    await clearAssignments(tx, ctx.workspaceId, ctx.memberId, {
      teamId,
      ownerId: teamMember.id,
    });
    await tx.teamMember.update({
      where: { id: teamMember.id },
      data: { active: false },
    });
  });
  publish(prisma,{kind:"access",workspaceId:ctx.workspaceId});
}

export async function listCategories(workspaceId: string) {
  return prisma.category.findMany({
    where: { workspaceId, active: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: { id: true, name: true, active: true, createdAt: true, routeTeamId: true },
  });
}

export async function createCategory(workspaceId: string, name: string) {
  try {
    return await prisma.category.create({
      data: { workspaceId, name },
      select: { id: true, name: true, active: true, createdAt: true, routeTeamId: true },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new AppError(409, "CATEGORY_NAME_EXISTS", "A category with this name already exists.");
    }
    throw error;
  }
}

export async function updateCategory(
  workspaceId: string,
  categoryId: string,
  input: { name?: string; active?: boolean },
) {
  const category = await prisma.category.findUnique({
    where: { workspaceId_id: { workspaceId, id: categoryId } },
    select: { id: true, name: true },
  });
  if (!category) {
    throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found in this workspace.");
  }
  if (input.active === false && category.name === OTHER_CATEGORY_NAME) {
    throw new AppError(409, "OTHER_CATEGORY_REQUIRED", "The Other category must stay active.");
  }
  try {
    return await prisma.category.update({
      where: { workspaceId_id: { workspaceId, id: categoryId } },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.active !== undefined ? { active: input.active } : {}),
      },
      select: { id: true, name: true, active: true, createdAt: true, routeTeamId: true },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new AppError(409, "CATEGORY_NAME_EXISTS", "A category with this name already exists.");
    }
    throw error;
  }
}

export async function setCategoryRouting(
  workspaceId: string,
  categoryId: string,
  teamId: string | null,
) {
  const category = await prisma.category.findUnique({
    where: { workspaceId_id: { workspaceId, id: categoryId } },
    select: { id: true },
  });
  if (!category) {
    throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found in this workspace.");
  }
  if (teamId !== null) {
    const team = await prisma.team.findUnique({
      where: { workspaceId_id: { workspaceId, id: teamId } },
      select: { id: true, active: true },
    });
    if (!team) {
      throw new AppError(404, "TEAM_NOT_FOUND", "Team not found in this workspace.");
    }
    if (!team.active) {
      throw new AppError(409, "TEAM_INACTIVE", "Routing requires an active team.");
    }
  }
  const updated = await prisma.category.update({
    where: { workspaceId_id: { workspaceId, id: categoryId } },
    data: { routeTeamId: teamId },
    select: { id: true, routeTeamId: true },
  });
  return { categoryId: updated.id, routeTeamId: updated.routeTeamId };
}