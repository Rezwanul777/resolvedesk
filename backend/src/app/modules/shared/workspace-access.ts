import { Role } from "../../../generated/prisma/enums.js";
import { prisma } from "../../lib/prisma.js";
import type { RequestUser } from "../../middleware/checkAuth.js";
import { AppError } from "../../utils/app-error.js";

export const STAFF_ROLES = [
  Role.AGENT,
  Role.MANAGER,
  Role.WORKSPACE_ADMIN,
  Role.ADMIN,
] as const;

export const MANAGER_ROLES = [
  Role.MANAGER,
  Role.WORKSPACE_ADMIN,
  Role.ADMIN,
] as const;

export async function resolveWorkspaceMember(workspaceId: string, userId: string) {
  const member = await prisma.member.findFirst({
    where: { workspaceId, userId, active: true },
    select: { id: true, workspaceId: true, userId: true },
  });
  if (!member) {
    throw new AppError(403, "WORKSPACE_ACCESS_DENIED", "You are not an active workspace member.");
  }
  return member;
}

export function requireStaff(user: RequestUser): void {
  if (!STAFF_ROLES.some((role) => role === user.role)) {
    throw new AppError(403, "STAFF_ACCESS_REQUIRED", "Staff access is required.");
  }
}

export function isManager(user: RequestUser): boolean {
  return MANAGER_ROLES.some((role) => role === user.role);
}
