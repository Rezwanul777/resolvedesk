import { request, requestPage } from "@/lib/api-client";
import * as authMock from "@/lib/auth-mock";
import type { AuditEntry } from "@/lib/audit-store";
import type { Paged } from "@/types/ticket";
import { USE_MOCK_API } from "@/lib/auth-api";
import * as mock from "@/lib/platform-mock";
import type { PlatformOverview } from "@/types/platform";

/**
 * ASSUMED: GET /platform/overview (super admin only, 403 otherwise). Aggregate counts only, see
 * types/platform.ts. Never return ticket text, subjects, customer names or emails.
 */
export function getPlatformOverview(): Promise<PlatformOverview> {
  if (USE_MOCK_API) return mock.getPlatformOverview();
  return request<PlatformOverview>("/platform/overview");
}

/**
 * ASSUMED (super admin only):
 *   GET    /platform/admins                -> [{id,name,email}]
 *   POST   /platform/admins   { email }    -> the person must already have an account; 404 / 409 with fields.email
 *   DELETE /platform/admins/:id            -> 409 LAST_ADMIN for the only one left
 *   GET    /platform/audit?page=&limit=    -> paged [{id,action,actorName,target,createdAt}], newest first, read-only
 * The backend writes audit rows itself for every platform action. Never put message text in them.
 */
export type PlatformAdmin = { id: string; name: string; email: string };

export function listPlatformAdmins(): Promise<PlatformAdmin[]> {
  if (USE_MOCK_API) return authMock.listPlatformAdmins();
  return request<PlatformAdmin[]>("/platform/admins");
}

export async function addPlatformAdmin(email: string): Promise<void> {
  if (USE_MOCK_API) return authMock.addPlatformAdmin(email);
  await request("/platform/admins", { method: "POST", body: { email } });
}

export async function removePlatformAdmin(id: string): Promise<void> {
  if (USE_MOCK_API) return authMock.removePlatformAdmin(id);
  await request(`/platform/admins/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function listAudit(page: number, limit = 20): Promise<Paged<AuditEntry>> {
  if (USE_MOCK_API) return mock.listAudit(page, limit);
  return requestPage<AuditEntry>("/platform/audit", { query: { page, limit } });
}