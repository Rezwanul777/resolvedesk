import { Role } from "../../../generated/prisma/enums.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import type { RequestUser } from "../../middleware/checkAuth.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/app-error.js";
import type { UpdateManagerSettingsSchema } from "./workspace-settings.validation.js";
import type { z } from "zod";

const settingsSelect = {
  id: true,
  name: true,
  slug: true,
  supportEmail: true,
  website: true,
  emailAlerts: true,
  slaAlerts: true,
  ticketAlerts: true,
} satisfies Prisma.WorkspaceSelect;

const managedMembershipWhere: Prisma.MemberWhereInput = {
  active: true,
  roles: {
    some: {
      role: { in: [Role.MANAGER, Role.WORKSPACE_ADMIN] },
    },
  },
};

async function getMyWorkspaces(user: RequestUser) {
  const memberships = await prisma.member.findMany({
    where: { userId: user.userId, active: true },
    include: {
      workspace: {
        select: {
          id: true,
          name: true,
          slug: true,
          timeZone: true,
          portalEnabled: true,
          createdAt: true,
        },
      },
      roles: { select: { role: true } },
    },
    orderBy: { workspace: { name: "asc" } },
  });

  return memberships.map(({ workspace, roles }) => ({
    workspace: { ...workspace, status: "ACTIVE" as const },
    roles: roles.flatMap(({ role }) => {
      if (role === Role.WORKSPACE_ADMIN) return [Role.MANAGER];
      return role === Role.CUSTOMER || role === Role.AGENT || role === Role.MANAGER
        ? [role]
        : [];
    }),
  }));
}

function workspaceAccessWhere(user: RequestUser, workspaceId?: string): Prisma.WorkspaceWhereInput {
  return {
    ...(workspaceId ? { id: workspaceId } : {}),
    ...(user.role === Role.ADMIN
      ? {}
      : {
          members: {
            some: {
              userId: user.userId,
              ...managedMembershipWhere,
            },
          },
        }),
  };
}

async function getManagedWorkspaces(user: RequestUser) {
  return prisma.workspace.findMany({
    where: workspaceAccessWhere(user),
    select: { id: true, name: true, slug: true },
    orderBy: { name: "asc" },
  });
}

async function getSettings(user: RequestUser, workspaceId: string) {
  const settings = await prisma.workspace.findFirst({
    where: workspaceAccessWhere(user, workspaceId),
    select: settingsSelect,
  });
  if (!settings) {
    throw new AppError(404, "WORKSPACE_NOT_FOUND", "Workspace not found.");
  }
  return settings;
}

async function updateSettings(
  user: RequestUser,
  workspaceId: string,
  input: z.infer<typeof UpdateManagerSettingsSchema>,
) {
  const existing = await prisma.workspace.findFirst({
    where: workspaceAccessWhere(user, workspaceId),
    select: { id: true },
  });
  if (!existing) {
    throw new AppError(404, "WORKSPACE_NOT_FOUND", "Workspace not found.");
  }

  return prisma.workspace.update({
    where: { id: workspaceId },
    data: input,
    select: settingsSelect,
  });
}

export const WorkspaceSettingsService = {
  getMyWorkspaces,
  getManagedWorkspaces,
  getSettings,
  updateSettings,
};
