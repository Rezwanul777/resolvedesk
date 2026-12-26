import {formats,mimeForName,normalizeMime} from "./attachment.formats.js";
import { z } from "zod";

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_MESSAGE = 5;

export const CreateUploadIntentSchema = z.object({
  workspaceId: z.uuid(),
  fileName: z.string().trim().min(1).max(255).refine(
    (value) => !/[\\/\u0000-\u001f]/.test(value),
    "File name must not contain path separators or control characters.",
  ),
  contentType: z.string().trim().max(160),
  bytes: z.number().int().min(1).max(MAX_ATTACHMENT_BYTES),
}).transform(v => ({...v, contentType: normalizeMime(v.contentType,v.fileName)}))
.refine(v => Object.hasOwn(formats,v.contentType) && mimeForName(v.fileName) === v.contentType,
  "Choose a matching TXT, PDF, PNG, JPG, JPEG, WebP, DOC or DOCX file.");

export type CreateUploadIntentInput = z.infer<typeof CreateUploadIntentSchema>;

export const AttachmentUploadIdsSchema = z
  .array(z.uuid())
  .max(MAX_ATTACHMENTS_PER_MESSAGE)
  .refine((ids) => new Set(ids).size === ids.length, "Attachment IDs must be unique.");
