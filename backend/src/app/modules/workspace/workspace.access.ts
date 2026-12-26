import { Role } from "../../../generated/prisma/enums.js";
import type { Request } from "express";
import type { RequestUser } from "../../middleware/checkAuth.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/app-error.js";

export const STAFF_ROLES: readonly Role[] = [
  Role.AGENT,
  Role.MANAGER,
  Role.WORKSPACE_ADMIN,
];

export interface WorkspaceContext {
  workspaceId: string;
  userId: string;
  memberId: string;
  roles: Role[];
}

export function requireRequestUser(req: Request): RequestUser {
  if (!req.user) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required.");
  }
  return req.user;
}

export async function assertEmailVerified(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { emailVerified: true },
  });
  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Account not found.");
  }
  if (!user.emailVerified) {
    throw new AppError(403, "EMAIL_NOT_VERIFIED", "Verify your email address first.");
  }
}

/**
 * Loads the workspace, the caller's Member record, and active MemberRole rows.
 * Permissions in this module are derived only from MemberRole, never from User.role.
 * Pass null for requiredRoles when any active member may proceed.
 */
export async function requireWorkspaceAccess(
  workspaceId: string,
  userId: string,
  requiredRoles: readonly Role[] | null,
): Promise<WorkspaceContext> {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { id: true },
  });
  if (!workspace) {
    throw new AppError(404, "WORKSPACE_NOT_FOUND", "Workspace not found.");
  }
  const member = await prisma.member.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: { id: true, active: true, roles: { select: { role: true } } },
  });
  if (!member) {
    throw new AppError(403, "WORKSPACE_ACCESS_DENIED", "You are not a member of this workspace.");
  }
  if (!member.active) {
    throw new AppError(403, "MEMBER_REVOKED", "Your membership in this workspace was revoked.");
  }
  const roles = member.roles.map((row) => row.role);
  if (requiredRoles && !requiredRoles.some((role) => roles.includes(role))) {
    throw new AppError(403, "WORKSPACE_FORBIDDEN", "You do not have the required workspace role.");
  }
  return { workspaceId, userId, memberId: member.id, roles };
}