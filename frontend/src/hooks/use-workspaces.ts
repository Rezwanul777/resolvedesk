"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  adminCreateWorkspace,
  createWorkspace,
  getAdminWorkspaces,
  getMyWorkspaces,
  getPublicWorkspace,
  isSlugAvailable,
  setWorkspaceStatus,
} from "@/lib/workspaces-api";
import type { WorkspaceStatus } from "@/types/workspace";

export const workspaceKeys = {
  mine: ["workspaces", "mine"] as const,
  admin: ["workspaces", "admin"] as const,
  public: (slug: string) => ["workspaces", "public", slug] as const,
  slug: (slug: string) => ["workspaces", "slug", slug] as const,
};

/** The businesses the signed-in person belongs to, and their role in each. */
export function useMyWorkspaces(enabled = true) {
  return useQuery({ queryKey: workspaceKeys.mine, queryFn: getMyWorkspaces, enabled });
}

/** A business's public page data. Works without signing in. */
export function usePublicWorkspace(slug: string) {
  return useQuery({
    queryKey: workspaceKeys.public(slug),
    queryFn: () => getPublicWorkspace(slug),
    retry: false,
  });
}

/** Checks whether an address name is free. Pass "" to skip. */
export function useSlugAvailable(slug: string) {
  return useQuery({
    queryKey: workspaceKeys.slug(slug),
    queryFn: () => isSlugAvailable(slug),
    enabled: slug.length > 0,
    staleTime: 10_000,
  });
}

/** Create my own business. I become its Manager. */
export function useCreateWorkspace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createWorkspace,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workspaces"] }),
  });
}

export function useAdminWorkspaces(enabled = true) {
  return useQuery({ queryKey: workspaceKeys.admin, queryFn: getAdminWorkspaces, enabled });
}

/** Super admin: create a business and choose its Manager. */
export function useAdminCreateWorkspace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminCreateWorkspace,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workspaces"] }),
  });
}

export function useSetWorkspaceStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: WorkspaceStatus }) =>
      setWorkspaceStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workspaces"] }),
  });
}