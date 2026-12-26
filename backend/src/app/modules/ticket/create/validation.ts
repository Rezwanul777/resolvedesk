import { AttachmentUploadIdsSchema } from "../../attachments/attachment.validation.js";
import { z } from "zod";

export const createRequest = z.object({
  workspaceId: z.uuid(),
  key: z.string().trim().min(1).max(255),
  body: z.strictObject({
    attachmentUploadIds: AttachmentUploadIdsSchema.optional(),
    subject: z.string().trim().min(3).max(160),
    description: z.string().trim().min(10).max(5000),
    categoryId: z.uuid(),
    requestedUrgency: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  }),
});
export type CreateRequest = z.infer<typeof createRequest>;
