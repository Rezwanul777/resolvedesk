"use client";

import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";

import * as api from "@/lib/manager-api";
import { ticketKeys } from "@/hooks/use-tickets";
import { workspaceKeys } from "@/hooks/use-workspaces";
import type { DashboardFilters, DashboardPeriod } from "@/types/manager";

// Everything starts with "manager" so one call can refresh it all. Customer and agent screens
// read some of the same data (categories, saved replies), so those keys are refreshed too.
const k = (name: string, id: string | undefined, ...rest: unknown[]) => ["manager", name, id ?? "", ...rest] as const;

export const managerKeys = {
  settings: (id?: string) => k("settings", id),
  members: (id?: string) => k("members", id),
  teams: (id?: string) => k("teams", id),
  categories: (id?: string) => k("categories", id),
  deadlines: (id?: string) => k("deadlines", id),
  saved: (id?: string) => k("saved", id),
  dashboard: (id: string | undefined, period: DashboardPeriod, filters: DashboardFilters = {}) => k("dashboard", id, period, filters.teamId ?? "", filters.agentId ?? ""),
};

function useQ<T>(key: QueryKey, fn: () => Promise<T>, enabled: boolean) {
  return useQuery({ queryKey: key, queryFn: fn, enabled, retry: false });
}

export const useSettings = (id?: string) => useQ(managerKeys.settings(id), () => api.getSettings(id!), !!id);
export const useMembers = (id?: string) => useQ(managerKeys.members(id), () => api.listMembers(id!), !!id);
export const useTeams = (id?: string) => useQ(managerKeys.teams(id), () => api.listTeams(id!), !!id);
export const useManagerCategories = (id?: string) => useQ(managerKeys.categories(id), () => api.listManagerCategories(id!), !!id);
export const useDeadlines = (id?: string) => useQ(managerKeys.deadlines(id), () => api.getDeadlines(id!), !!id);
export const useManagerSavedReplies = (id?: string) => useQ(managerKeys.saved(id), () => api.listSavedRepliesForManager(id!), !!id);
export const useDashboard = (id: string | undefined, period: DashboardPeriod, filters: DashboardFilters = {}) =>
  useQ(managerKeys.dashboard(id, period, filters), () => api.getDashboard(id!, period, filters), !!id);
export const useInvitation = (token: string) => useQ(["invitation", token], () => api.getInvitation(token), true);

/** Runs a change, then refreshes everything the Manager screens and other roles may show. */
function useChange<I, O>(fn: (input: I) => Promise<O>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["manager"] });
      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
      queryClient.invalidateQueries({ queryKey: workspaceKeys.mine });
    },
  });
}

export const useUpdateSettings = (id: string) => useChange((input: Parameters<typeof api.updateSettings>[1]) => api.updateSettings(id, input));
export const useInviteMember = (id: string) => useChange((input: Parameters<typeof api.inviteMember>[1]) => api.inviteMember(id, input));
export const useChangeMemberRole = (id: string) =>
  useChange((v: { memberId: string; role: Parameters<typeof api.changeMemberRole>[2] }) => api.changeMemberRole(id, v.memberId, v.role));
export const useRemoveMember = (id: string) => useChange((memberId: string) => api.removeMember(id, memberId));
export const useResendInvite = (id: string) => useChange((memberId: string) => api.resendMemberInvite(id, memberId));
export const useSaveTeam = (id: string) => useChange((input: Parameters<typeof api.saveTeam>[1]) => api.saveTeam(id, input));
export const useDeleteTeam = (id: string) => useChange((teamId: string) => api.deleteTeam(id, teamId));
export const useSaveCategory = (id: string) => useChange((input: Parameters<typeof api.saveCategory>[1]) => api.saveCategory(id, input));
export const useSaveDeadlines = (id: string) => useChange((input: Parameters<typeof api.saveDeadlines>[1]) => api.saveDeadlines(id, input));
export const useSaveSavedReply = (id: string) => useChange((input: Parameters<typeof api.saveSavedReply>[1]) => api.saveSavedReply(id, input));
export const useDeleteSavedReply = (id: string) => useChange((replyId: string) => api.deleteSavedReply(id, replyId));
export const useAcceptInvitation = () => useChange((token: string) => api.acceptInvitation(token));