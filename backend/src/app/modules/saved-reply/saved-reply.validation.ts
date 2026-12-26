import { z } from "zod";

export const CreateSavedReplySchema = z.object({
  workspaceId: z.uuid(),
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(10000),
  scope: z.enum(["personal", "shared"]).default("personal"),
});

export const UpdateSavedReplySchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    body: z.string().trim().min(1).max(10000).optional(),
  })
  .refine((input) => input.title !== undefined || input.body !== undefined, "Provide at least one field to update.");
