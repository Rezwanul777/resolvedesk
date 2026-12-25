import { ArticlePublicationState, Role } from "../../../generated/prisma/enums.js";
import { prisma } from "../../lib/prisma.js";
import type { RequestUser } from "../../middleware/checkAuth.js";
import { AppError } from "../../utils/app-error.js";
import {
  requireStaff,
  resolveWorkspaceMember,
  STAFF_ROLES,
} from "../shared/workspace-access.js";

function queryString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function isStaff(user: RequestUser): boolean {
  return STAFF_ROLES.some((role) => role === user.role);
}

const list = async (
  user: RequestUser,
  workspaceId: string,
  query: { q?: unknown; categoryId?: unknown; cursor?: unknown; limit?: unknown },
) => {
  await resolveWorkspaceMember(workspaceId, user.userId);
  const staff = isStaff(user);
  const q = queryString(query.q);
  const categoryId = queryString(query.categoryId);
  const cursor = queryString(query.cursor);
  if (categoryId && !isUuid(categoryId)) {
    throw new AppError(400, "INVALID_CATEGORY_ID", "categoryId must be a UUID.");
  }
  if (cursor && !isUuid(cursor)) {
    throw new AppError(400, "INVALID_CURSOR", "Cursor must be a UUID.");
  }
  const parsedLimit = Number(query.limit);
  const limit = Number.isInteger(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 50) : 20;
  const where = {
    workspaceId,
    publicationState: staff
      ? { not: ArticlePublicationState.WITHDRAWN }
      : ArticlePublicationState.PUBLISHED,
    ...(categoryId ? { categoryId, category: { active: true } } : {}),
    ...(q
      ? staff
        ? {
            versions: {
              some: {
                OR: [
                  { title: { contains: q, mode: "insensitive" as const } },
                  { body: { contains: q, mode: "insensitive" as const } },
                ],
              },
            },
          }
        : {
            publishedVersion: {
              is: {
                OR: [
                  { title: { contains: q, mode: "insensitive" as const } },
                  { body: { contains: q, mode: "insensitive" as const } },
                ],
              },
            },
          }
      : {}),
  };

  if (cursor) {
    const cursorArticle = await prisma.article.findUnique({
      where: { id: cursor },
      select: { id: true, workspaceId: true, publicationState: true },
    });
    if (
      !cursorArticle ||
      cursorArticle.workspaceId !== workspaceId ||
      cursorArticle.publicationState === ArticlePublicationState.WITHDRAWN ||
      (!staff && cursorArticle.publicationState !== ArticlePublicationState.PUBLISHED)
    ) {
      throw new AppError(400, "INVALID_CURSOR", "Cursor does not refer to a visible article.");
    }
  }

  const rows = await prisma.article.findMany({
    where,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    take: limit + 1,
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    include: {
      category: { select: { id: true, name: true } },
      publishedVersion: { select: { id: true, versionNumber: true, title: true, body: true } },
      ...(staff
        ? { versions: { take: 1, orderBy: { versionNumber: "desc" as const }, select: { id: true, versionNumber: true, title: true, body: true } } }
        : {}),
    },
  });
  const hasMore = rows.length > limit;
  const items = rows.slice(0, limit).map((article) => {
    const currentVersion = staff
      ? article.versions[0] ?? article.publishedVersion
      : article.publishedVersion;
    return {
      id: article.id,
      workspaceId: article.workspaceId,
      category: article.category,
      publicationState: article.publicationState,
      publishedVersionId: article.publishedVersionId,
      currentVersion,
      updatedAt: article.updatedAt,
    };
  });
  return { items, nextCursor: hasMore ? items.at(-1)?.id ?? null : null };
};

const getById = async (user: RequestUser, articleId: string) => {
  const article = await prisma.article.findUnique({
    where: { id: articleId },
    include: {
      category: { select: { id: true, name: true, active: true } },
      publishedVersion: true,
      versions: { orderBy: { versionNumber: "desc" } },
    },
  });
  if (!article) throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
  await resolveWorkspaceMember(article.workspaceId, user.userId);

  const staff = isStaff(user);
  if (
    !article.category.active ||
    (!staff &&
      (article.publicationState !== ArticlePublicationState.PUBLISHED || !article.publishedVersion))
  ) {
    throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
  }
  if (!staff && article.publicationState === ArticlePublicationState.WITHDRAWN) {
    throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
  }
  if (!staff) {
    return {
      id: article.id,
      workspaceId: article.workspaceId,
      category: { id: article.category.id, name: article.category.name },
      publicationState: article.publicationState,
      publishedVersion: article.publishedVersion,
    };
  }
  return {
    id: article.id,
    workspaceId: article.workspaceId,
    category: { id: article.category.id, name: article.category.name },
    publicationState: article.publicationState,
    publishedVersionId: article.publishedVersionId,
    publishedVersion: article.publishedVersion,
    versions: article.versions,
  };
};

const create = async (
  user: RequestUser,
  input: { workspaceId: string; categoryId: string; title: string; body: string },
) => {
  requireStaff(user);
  const member = await resolveWorkspaceMember(input.workspaceId, user.userId);
  const category = await prisma.category.findFirst({
    where: { id: input.categoryId, workspaceId: input.workspaceId, active: true },
    select: { id: true },
  });
  if (!category) throw new AppError(404, "CATEGORY_NOT_FOUND", "Active category not found.");

  return prisma.$transaction(async (tx) => {
    const article = await tx.article.create({
      data: {
        workspaceId: input.workspaceId,
        categoryId: category.id,
        createdByMemberId: member.id,
      },
    });
    const version = await tx.articleVersion.create({
      data: {
        workspaceId: input.workspaceId,
        articleId: article.id,
        versionNumber: 1,
        title: input.title,
        body: input.body,
        createdByMemberId: member.id,
      },
    });
    return { ...article, versions: [version] };
  });
};

const createVersion = async (
  user: RequestUser,
  articleId: string,
  input: { title: string; body: string },
) => {
  requireStaff(user);
  const article = await prisma.article.findUnique({
    where: { id: articleId },
    select: { id: true, workspaceId: true },
  });
  if (!article) throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
  const member = await resolveWorkspaceMember(article.workspaceId, user.userId);

  return prisma.$transaction(async (tx) => {
    const updated = await tx.article.update({
      where: { id: article.id },
      data: { nextVersionNumber: { increment: 1 } },
      select: { nextVersionNumber: true },
    });
    return tx.articleVersion.create({
      data: {
        workspaceId: article.workspaceId,
        articleId: article.id,
        versionNumber: updated.nextVersionNumber - 1,
        title: input.title,
        body: input.body,
        createdByMemberId: member.id,
      },
    });
  });
};

const updatePublication = async (
  user: RequestUser,
  articleId: string,
  input: { action: "publish"; versionId: string } | { action: "withdraw" },
) => {
  if (!isStaff(user) || (user.role !== Role.MANAGER && user.role !== Role.WORKSPACE_ADMIN && user.role !== Role.ADMIN)) {
    throw new AppError(403, "MANAGER_ACCESS_REQUIRED", "Manager access is required.");
  }
  const article = await prisma.article.findUnique({
    where: { id: articleId },
    select: { id: true, workspaceId: true },
  });
  if (!article) throw new AppError(404, "ARTICLE_NOT_FOUND", "Article not found.");
  await resolveWorkspaceMember(article.workspaceId, user.userId);

  if (input.action === "withdraw") {
    return prisma.article.update({
      where: { id: article.id },
      data: {
        publicationState: ArticlePublicationState.WITHDRAWN,
        publishedVersionId: null,
      },
      select: {
        id: true,
        workspaceId: true,
        publicationState: true,
        publishedVersionId: true,
      },
    });
  }

  const version = await prisma.articleVersion.findFirst({
    where: { id: input.versionId, articleId: article.id, workspaceId: article.workspaceId },
    select: { id: true },
  });
  if (!version) throw new AppError(404, "ARTICLE_VERSION_NOT_FOUND", "Article version not found.");
  return prisma.article.update({
    where: { id: article.id },
    data: {
      publicationState: ArticlePublicationState.PUBLISHED,
      publishedVersionId: version.id,
    },
    select: {
      id: true,
      workspaceId: true,
      publicationState: true,
      publishedVersionId: true,
    },
  });
};

export const ArticleService = { list, getById, create, createVersion, updatePublication };
