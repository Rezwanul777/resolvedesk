import { z } from "zod";

export const CreateArticleSchema = z.object({
  workspaceId: z.uuid(),
  categoryId: z.uuid(),
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(50000),
});

export const CreateArticleVersionSchema = z.object({
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(50000),
});

export const PublishArticleSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("publish"), versionId: z.uuid() }),
  z.object({ action: z.literal("withdraw") }),
]);
