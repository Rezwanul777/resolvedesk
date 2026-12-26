import { z } from "zod";
import { AttachmentUploadIdsSchema } from "../attachments/attachment.validation.js";

export const CreateTicketSchema = z.object({
  workspaceId: z.uuid(),
  subject: z.string().trim().min(3).max(160),
  body: z.string().trim().min(1).max(10000),
  categoryId: z.uuid().optional(),
  teamId: z.uuid().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  attachmentUploadIds: AttachmentUploadIdsSchema.default([]),
});

export const UpdateTicketStatusSchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "WAITING_FOR_CUSTOMER", "RESOLVED", "CLOSED"]),
});

export const ReopenTicketSchema = z.object({
  reason: z.string().trim().min(1).max(5000),
});

export const CreateMessageSchema = z
  .object({
    body: z.string().trim().min(1).max(10000),
    visibility: z.enum(["PUBLIC", "INTERNAL"]).default("PUBLIC"),
    clientMessageId: z.string().trim().min(1).max(128).optional(),
    attachmentUploadIds: AttachmentUploadIdsSchema.default([]),
    mentionMemberIds: z.array(z.uuid()).max(20).default([]),
  })
  .refine(
    (input) => input.mentionMemberIds.length === 0 || input.visibility === "INTERNAL",
    "Mentions are allowed only on internal messages.",
  );

export const CreateFeedbackSchema = z.object({
  stars: z.number().int().min(1).max(5),
  comment: z.string().trim().min(1).max(1000).optional(),
});
