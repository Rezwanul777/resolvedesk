import { request, requestPage } from "@/lib/api-client";
import type { Role } from "@/types/auth";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: "ACTIVE" | "BLOCKED" | "DELETED";
  createdAt: string;
  updatedAt: string;
};

export type AdminUserQuery = {
  role?: Role;
  search?: string;
  page?: number;
  limit?: number;
};

export type AdminDashboardStats = {
  users: {
    total: number;
    customers: number;
    agents: number;
    managers: number;
    admins: number;
  };
};

export function listAdminUsers(query: AdminUserQuery = {}) {
  return requestPage<AdminUser>("/admin/users", {
    query: {
      page: query.page ?? 1,
      limit: query.limit ?? 100,
      role: query.role,
      search: query.search || undefined,
    },
  });
}

export function getAdminDashboardStats() {
  return request<AdminDashboardStats>("/admin/dashboard-stats");
}
