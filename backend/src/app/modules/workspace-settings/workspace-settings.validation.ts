import { z } from "zod";

const nullableEmail = z.union([z.email(), z.literal(""), z.null()]).transform((value) => value || null);
const nullableUrl = z.union([z.url(), z.literal(""), z.null()]).transform((value) => value || null);

export const UpdateManagerSettingsSchema = z.object({
  name: z.string().trim().min(1).max(120),
  supportEmail: nullableEmail,
  website: nullableUrl,
  emailAlerts: z.boolean(),
  slaAlerts: z.boolean(),
  ticketAlerts: z.boolean(),
});
