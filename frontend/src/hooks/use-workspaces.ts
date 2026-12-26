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
import { useCurrentUser } from "@/hooks/use-auth";
import type { WorkspaceStatus } from "@/types/workspace";

export const workspaceKeys = {
  mine: ["workspaces", "mine"] as const,
  admin: ["workspaces", "admin"] as const,
  public: (slug: string) => ["workspaces", "public", slug] as const,
  slug: (slug: string) => ["workspaces", "slug", slug] as const,
};

/** The businesses the signed-in person belongs to, and their role in each. */
export function useMyWorkspaces(enabled = true) {
  const { data: user } = useCurrentUser();
  return useQuery({
    queryKey: workspaceKeys.mine,
    queryFn: () => getMyWorkspaces(user),
    enabled: enabled && !!user,
  });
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
  const { data: user } = useCurrentUser();
  return useMutation({
    mutationFn: (input: Parameters<typeof createWorkspace>[0]) => createWorkspace(input, user),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workspaces"] }),
  });
}

export function useAdminWorkspaces(enabled = true) {
  const { data: user } = useCurrentUser();
  return useQuery({
    queryKey: workspaceKeys.admin,
    queryFn: () => getAdminWorkspaces(user),
    enabled: enabled && !!user,
  });
}

/** Super admin: create a business and choose its Manager. */
export function useAdminCreateWorkspace() {
  const queryClient = useQueryClient();
  const { data: user } = useCurrentUser();
  return useMutation({
    mutationFn: (input: Parameters<typeof adminCreateWorkspace>[0]) =>
      adminCreateWorkspace(input, user),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workspaces"] }),
  });
}

export function useSetWorkspaceStatus() {
  const queryClient = useQueryClient();
  const { data: user } = useCurrentUser();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: WorkspaceStatus }) =>
      setWorkspaceStatus(id, status, user),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workspaces"] }),
  });
}