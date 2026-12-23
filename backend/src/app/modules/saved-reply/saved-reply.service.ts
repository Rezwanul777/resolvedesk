import type { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import type { RequestUser } from "../../middleware/checkAuth.js";
import { AppError } from "../../utils/app-error.js";
import {
  isManager,
  requireStaff,
  resolveWorkspaceMember,
} from "../shared/workspace-access.js";

type ReplyScope = "personal" | "shared";

function normalizeQuery(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function cursorValue(value: unknown): string | undefined {
  const cursor = normalizeQuery(value);
  if (cursor && !zUuid(cursor)) {
    throw new AppError(400, "INVALID_CURSOR", "Cursor must be a UUID.");
  }
  return cursor;
}

function zUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function scopeFromOwner(ownerMemberId: string | null): ReplyScope {
  return ownerMemberId === null ? "shared" : "personal";
}

const list = async (
  user: RequestUser,
  workspaceId: string,
  query: { q?: unknown; scope?: unknown; cursor?: unknown; limit?: unknown },
) => {
  requireStaff(user);
  const member = await resolveWorkspaceMember(workspaceId, user.userId);
  const scope = query.scope === "shared" || query.scope === "personal" ? query.scope : undefined;
  if (query.scope !== undefined && query.scope !== "shared" && query.scope !== "personal") {
    throw new AppError(400, "INVALID_SCOPE", "Scope must be shared or personal.");
  }
  const q = normalizeQuery(query.q);
  const cursor = cursorValue(query.cursor);
  const parsedLimit = Number(query.limit);
  const limit = Number.isInteger(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 50) : 20;
  const visibilityWhere: Prisma.SavedReplyWhereInput =
    scope === "shared"
      ? { ownerMemberId: null }
      : scope === "personal"
        ? { ownerMemberId: member.id }
        : { OR: [{ ownerMemberId: null }, { ownerMemberId: member.id }] };
  const where: Prisma.SavedReplyWhereInput = {
    workspaceId,
    ...visibilityWhere,
    ...(q
      ? {
          AND: [
            {
              OR: [
                { title: { contains: q, mode: "insensitive" } },
                { body: { contains: q, mode: "insensitive" } },
              ],
            },
          ],
        }
      : {}),
  };

  if (cursor) {
    const cursorReply = await prisma.savedReply.findUnique({
      where: { id: cursor },
      select: { id: true, workspaceId: true, ownerMemberId: true },
    });
    if (
      !cursorReply ||
      cursorReply.workspaceId !== workspaceId ||
      !(cursorReply.ownerMemberId === null || cursorReply.ownerMemberId === member.id) ||
      (scope === "shared" && cursorReply.ownerMemberId !== null) ||
      (scope === "personal" && cursorReply.ownerMemberId !== member.id)
    ) {
      throw new AppError(400, "INVALID_CURSOR", "Cursor does not refer to a visible saved reply.");
    }
  }

  const rows = await prisma.savedReply.findMany({
    where,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    take: limit + 1,
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
  });
  const hasMore = rows.length > limit;
  const items = rows.slice(0, limit).map((reply) => ({
    ...reply,
    scope: scopeFromOwner(reply.ownerMemberId),
  }));
  return {
    items,
    nextCursor: hasMore ? items.at(-1)?.id ?? null : null,
  };
};

const create = async (
  user: RequestUser,
  input: { workspaceId: string; title: string; body: string; scope: ReplyScope },
) => {
  requireStaff(user);
  const member = await resolveWorkspaceMember(input.workspaceId, user.userId);
  if (input.scope === "shared" && !isManager(user)) {
    throw new AppError(403, "SHARED_REPLY_MANAGER_REQUIRED", "Only managers can create shared saved replies.");
  }
  const reply = await prisma.savedReply.create({
    data: {
      workspaceId: input.workspaceId,
      ownerMemberId: input.scope === "personal" ? member.id : null,
      title: input.title,
      body: input.body,
    },
  });
  return { ...reply, scope: input.scope };
};

async function authorizeMutation(user: RequestUser, id: string) {
  requireStaff(user);
  const reply = await prisma.savedReply.findUnique({ where: { id } });
  if (!reply) throw new AppError(404, "SAVED_REPLY_NOT_FOUND", "Saved reply not found.");
  const member = await resolveWorkspaceMember(reply.workspaceId, user.userId);
  const canEdit = reply.ownerMemberId === member.id || (reply.ownerMemberId === null && isManager(user));
  if (!canEdit) {
    throw new AppError(403, "SAVED_REPLY_ACCESS_DENIED", "You cannot modify this saved reply.");
  }
  return reply;
}

const update = async (user: RequestUser, id: string, input: { title?: string; body?: string }) => {
  const reply = await authorizeMutation(user, id);
  const updated = await prisma.savedReply.update({
    where: { id: reply.id },
    data: input,
  });
  return { ...updated, scope: scopeFromOwner(updated.ownerMemberId) };
};

const remove = async (user: RequestUser, id: string): Promise<void> => {
  const reply = await authorizeMutation(user, id);
  await prisma.savedReply.delete({ where: { id: reply.id } });
};

export const SavedReplyService = { list, create, update, remove };
