import { randomUUID } from "node:crypto";
import { Role } from "../../../generated/prisma/enums.js";
import { prisma } from "../../lib/prisma.js";
import type { RequestUser } from "../../middleware/checkAuth.js";
import { AppError } from "../../utils/app-error.js";

interface CreateWorkspaceInput {
  name: string;
  slug: string;
  timeZone: string;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

async function create(user: RequestUser, input: CreateWorkspaceInput) {
  const identity = await prisma.user.findUnique({
    where: { id: user.userId },
    select: { emailVerified: true },
  });
  if (!identity?.emailVerified) {
    throw new AppError(403, "EMAIL_VERIFICATION_REQUIRED", "Verify your email before creating a workspace.");
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.create({
        data: { id: randomUUID(), ...input },
        select: {
          id: true,
          name: true,
          slug: true,
          timeZone: true,
          createdAt: true,
        },
      });
      const member = await tx.member.create({
        data: { workspaceId: workspace.id, userId: user.userId },
        select: { id: true },
      });
      await tx.memberRole.create({
        data: {
          workspaceId: workspace.id,
          memberId: member.id,
          role: user.role,
        },
      });
      return workspace;
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new AppError(409, "WORKSPACE_SLUG_TAKEN", "A workspace with this slug already exists.");
    }
    throw error;
  }
}

export const WorkspaceService = { create };
