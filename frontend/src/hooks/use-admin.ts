"use client";

import { useQuery } from "@tanstack/react-query";

import { getAdminDashboardStats, listAdminUsers, type AdminUserQuery } from "@/lib/admin-api";

export const adminKeys = {
  all: ["admin"] as const,
  dashboardStats: ["admin", "dashboard-stats"] as const,
  users: (query: AdminUserQuery) => ["admin", "users", query] as const,
};

export function useAdminDashboardStats(enabled = true) {
  return useQuery({
    queryKey: adminKeys.dashboardStats,
    queryFn: getAdminDashboardStats,
    enabled,
    staleTime: 30_000,
  });
}

export function useAdminUsers(query: AdminUserQuery, enabled = true) {
  return useQuery({
    queryKey: adminKeys.users(query),
    queryFn: () => listAdminUsers(query),
    enabled,
    staleTime: 15_000,
  });
}
