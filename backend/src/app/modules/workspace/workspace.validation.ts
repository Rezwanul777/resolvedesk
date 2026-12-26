import { z } from "zod";
 import { Role } from "../../../generated/prisma/enums.js";

export function parse<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (!result.success) throw result.error;
  return result.data;
}

function isIanaTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}

const nameSchema = z.string().trim().min(1).max(100);
const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(40)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and single hyphens.");
const timeZoneSchema = z
  .string()
  .trim()
  .refine(isIanaTimeZone, "Use a valid IANA time zone such as Asia/Dhaka.");
const roleNameSchema = z.string().trim().min(1).max(60);

export const workspaceRoleSchema = z.enum([Role.WORKSPACE_ADMIN, Role.MANAGER, Role.AGENT, Role.CUSTOMER]);

export const createWorkspaceSchema = z.object({
  name: nameSchema,
  slug: slugSchema,
  timeZone: timeZoneSchema.optional(),
});

export const workspaceIdParams = z.object({ workspaceId: z.uuid() });

export const memberIdParams = z.object({ workspaceId: z.uuid(), memberId: z.uuid() });
export const teamIdParams = z.object({ workspaceId: z.uuid(), teamId: z.uuid() });
export const teamMemberParams = z.object({
  workspaceId: z.uuid(),
  teamId: z.uuid(),
  memberId: z.uuid(),
});
export const categoryIdParams = z.object({ workspaceId: z.uuid(), categoryId: z.uuid() });

export const updateSettingsSchema = z
  .object({
    name: nameSchema.optional(),
    timeZone: timeZoneSchema.optional(),
    portalEnabled: z.boolean().optional(),
  })
  .refine((value) => value.name !== undefined || value.timeZone !== undefined || value.portalEnabled !== undefined, {
    message: "Provide at least one of name, timeZone, or portalEnabled.",
  });

export const routingDefaultSchema = z.object({ teamId: z.uuid() });

export const listMembersQuery = z.object({
  q: z.string().trim().max(100).optional(),
  role: workspaceRoleSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const replaceMemberRolesSchema = z.object({
  roles: z.array(workspaceRoleSchema).min(1, "Provide at least one role."),
});

export const memberActiveSchema = z.object({ active: z.boolean() });

export const createInvitationSchema = z.object({
  email: z.email().transform((value) => value.trim().toLowerCase()),
  roles: z.array(workspaceRoleSchema).min(1, "Provide at least one role."),
});

export const acceptInvitationSchema = z.object({
  token: z.string().min(16).max(256),
});

export const listTeamsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const createTeamSchema = z.object({ name: roleNameSchema });

export const updateTeamSchema = z.object({ name: roleNameSchema.optional() });

export const createCategorySchema = z.object({ name: roleNameSchema });

export const updateCategorySchema = z
  .object({
    name: roleNameSchema.optional(),
    active: z.boolean().optional(),
  })
  .refine((value) => value.name !== undefined || value.active !== undefined, {
    message: "Provide at least one of name or active.",
  });

export const categoryRoutingSchema = z.object({ teamId: z.uuid().nullable() });