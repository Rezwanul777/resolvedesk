"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  deleteArticle,
  getPublicArticle,
  listManagerArticles,
  listPublicArticles,
  saveArticle,
  sendArticleFeedback,
} from "@/lib/articles-api";
import type { SaveArticleInput } from "@/types/article";

export const articleKeys = {
  all: ["articles"] as const,
  list: (slug: string, q: string) => ["articles", "list", slug, q] as const,
  one: (slug: string, id: string) => ["articles", "one", slug, id] as const,
  manager: (wid: string) => ["articles", "manager", wid] as const,
};

export function usePublicArticles(slug: string, q = "", enabled = true) {
  return useQuery({
    queryKey: articleKeys.list(slug, q),
    queryFn: () => listPublicArticles(slug, { q, limit: q ? 3 : 50 }),
    enabled,
    // Keep the old list on screen while a new search loads.
    placeholderData: (previous) => previous,
  });
}

export function usePublicArticle(slug: string, id: string) {
  return useQuery({
    queryKey: articleKeys.one(slug, id),
    queryFn: () => getPublicArticle(slug, id),
    retry: false,
    // Opening an article counts one view, so do not load it again on every focus.
    refetchOnWindowFocus: false,
    staleTime: Infinity,
  });
}

export function useArticleFeedback(slug: string, id: string) {
  return useMutation({ mutationFn: (helpful: boolean) => sendArticleFeedback(slug, id, helpful) });
}

export function useManagerArticles(workspaceId: string | undefined) {
  return useQuery({
    queryKey: articleKeys.manager(workspaceId ?? ""),
    queryFn: () => listManagerArticles(workspaceId!),
    enabled: !!workspaceId,
  });
}

export function useSaveArticle(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveArticleInput) => saveArticle(workspaceId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: articleKeys.all }),
  });
}

export function useDeleteArticle(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteArticle(workspaceId, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: articleKeys.all }),
  });
}