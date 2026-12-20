import { z } from "zod";

export const CreateTicketSchema = z.object({
  workspaceId: z.uuid(),
  subject: z.string().trim().min(3).max(160),
  body: z.string().trim().min(1).max(10000),
  categoryId: z.uuid().optional(),
  teamId: z.uuid().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
});

export const UpdateTicketStatusSchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "WAITING_FOR_CUSTOMER", "RESOLVED", "CLOSED"]),
});
