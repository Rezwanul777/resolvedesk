import { z } from "zod";

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_MESSAGE = 5;

export const CreateUploadIntentSchema = z.object({
  workspaceId: z.uuid(),
  fileName: z.string().trim().min(1).max(255).refine(
    (value) => !/[\\/\u0000-\u001f]/.test(value),
    "File name must not contain path separators or control characters.",
  ),
  contentType: z.enum(["application/pdf", "image/png", "image/jpeg"]),
  bytes: z.number().int().min(1).max(MAX_ATTACHMENT_BYTES),
});

export const AttachmentUploadIdsSchema = z
  .array(z.uuid())
  .max(MAX_ATTACHMENTS_PER_MESSAGE)
  .refine((ids) => new Set(ids).size === ids.length, "Attachment IDs must be unique.");
