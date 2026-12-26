import type { WorkspaceStatus } from "@/types/workspace";

/** Numbers only. Nothing here may reveal what customers wrote. */
export type PlatformOverview = {
  businesses: number;
  active: number;
  suspended: number;
  pendingManagers: number;
  accounts: number;
  ticketsTotal: number;
  ticketsLast7Days: number;
  recentBusinesses: { id: string; name: string; slug: string; status: WorkspaceStatus; createdAt: string }[];
};