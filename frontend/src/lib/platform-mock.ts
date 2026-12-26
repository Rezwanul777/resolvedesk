/**
 * MOCK PLATFORM OVERVIEW. The super admin sees counts only: never ticket subjects, messages or
 * the people inside a business. The backend must return aggregate numbers and nothing else.
 */
import { ApiError } from "@/lib/api-client";
import { readAudit, type AuditEntry } from "@/lib/audit-store";
import { countMockUsers, getCurrentUser } from "@/lib/auth-mock";
import { readDb } from "@/lib/tickets-mock";
import { getAdminWorkspaces } from "@/lib/workspaces-mock";
import type { PlatformOverview } from "@/types/platform";

export async function getPlatformOverview(): Promise<PlatformOverview> {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    throw new ApiError("Forbidden. You don't have permission to access this resource.", { status: 403, code: "FORBIDDEN" });
  }
  const businesses = await getAdminWorkspaces(user);
  const db = readDb();
  const week = Date.now() - 7 * 86_400_000;
  return {
    businesses: businesses.length,
    active: businesses.filter((b) => b.status === "ACTIVE").length,
    suspended: businesses.filter((b) => b.status === "SUSPENDED").length,
    pendingManagers: businesses.filter((b) => b.managerPending).length,
    accounts: countMockUsers(),
    ticketsTotal: db.tickets.length,
    ticketsLast7Days: db.tickets.filter((t) => new Date(t.createdAt).getTime() >= week).length,
    recentBusinesses: [...businesses]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5)
      .map((b) => ({ id: b.id, name: b.name, slug: b.slug, status: b.status, createdAt: b.createdAt })),
  };
}

/** GET /platform/audit?page=&limit=  (newest first, read-only) */
export async function listAudit(page: number, limit: number): Promise<{ data: AuditEntry[]; meta: { page: number; limit: number; total: number; totalPages: number } }> {
  await new Promise((r) => setTimeout(r, 300));
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    throw new ApiError("Forbidden. You don't have permission to access this resource.", { status: 403, code: "FORBIDDEN" });
  }
  const all = readAudit().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const totalPages = Math.max(1, Math.ceil(all.length / limit));
  const p = Math.min(Math.max(page, 1), totalPages);
  return { data: all.slice((p - 1) * limit, p * limit), meta: { page: p, limit, total: all.length, totalPages } };
}