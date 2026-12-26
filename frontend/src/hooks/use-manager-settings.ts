"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  getManagerWorkspaceSettings,
  listManagedWorkspaces,
  updateManagerWorkspaceSettings,
  type UpdateManagerWorkspaceSettings,
} from "@/lib/manager-settings-api";

export const managerSettingsKeys = {
  workspaces: ["manager-settings", "workspaces"] as const,
  settings: (workspaceId: string) => ["manager-settings", workspaceId] as const,
};

export function useManagedWorkspaces(enabled = true) {
  return useQuery({
    queryKey: managerSettingsKeys.workspaces,
    queryFn: listManagedWorkspaces,
    enabled,
    retry: false,
  });
}

export function useManagerWorkspaceSettings(workspaceId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: managerSettingsKeys.settings(workspaceId ?? ""),
    queryFn: () => {
      if (!workspaceId) {
        throw new Error("A workspace must be selected before loading its settings.");
      }
      return getManagerWorkspaceSettings(workspaceId);
    },
    enabled: enabled && !!workspaceId,
    retry: false,
  });
}

export function useSaveManagerWorkspaceSettings(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateManagerWorkspaceSettings) =>
      updateManagerWorkspaceSettings(workspaceId, input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: managerSettingsKeys.settings(workspaceId) }),
        queryClient.invalidateQueries({ queryKey: managerSettingsKeys.workspaces }),
      ]);
    },
  });
}
