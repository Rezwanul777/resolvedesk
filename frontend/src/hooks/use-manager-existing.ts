"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  getManagerTicket,
  listManagerArticles,
  listManagerTickets,
  updateManagerTicketStatus,
} from "@/lib/manager-existing-api";
import type { TicketStatus } from "@/types/ticket";

export const globalManagerKeys = {
  tickets: (workspaceId: string, page: number, limit: number, status?: TicketStatus, search?: string) =>
    ["global-manager", "tickets", workspaceId, page, limit, status ?? "", search ?? ""] as const,
  ticket: (workspaceId: string, ticketId: string) =>
    ["global-manager", "ticket", workspaceId, ticketId] as const,
  overview: (workspaceId: string) => ["global-manager", "overview", workspaceId] as const,
  articles: (workspaceId: string) => ["global-manager", "articles", workspaceId] as const,
};

export function useGlobalManagerTickets(
  workspaceId: string | undefined,
  query: { page: number; limit: number; status?: TicketStatus; search?: string },
) {
  return useQuery({
    queryKey: globalManagerKeys.tickets(workspaceId ?? "", query.page, query.limit, query.status, query.search),
    queryFn: () => {
      if (!workspaceId) throw new Error("A workspace must be selected to load tickets.");
      return listManagerTickets(workspaceId, query);
    },
    enabled: !!workspaceId,
    retry: false,
  });
}

export function useGlobalManagerTicket(workspaceId: string | undefined, ticketId: string) {
  return useQuery({
    queryKey: globalManagerKeys.ticket(workspaceId ?? "", ticketId),
    queryFn: () => {
      if (!workspaceId) throw new Error("A workspace must be selected to load this ticket.");
      return getManagerTicket(workspaceId, ticketId);
    },
    enabled: !!workspaceId && !!ticketId,
    retry: false,
  });
}

export function useGlobalManagerOverview(workspaceId: string | undefined) {
  return useQuery({
    queryKey: globalManagerKeys.overview(workspaceId ?? ""),
    queryFn: async () => {
      if (!workspaceId) throw new Error("A workspace must be selected to load its overview.");
      const statuses: TicketStatus[] = ["OPEN", "IN_PROGRESS", "WAITING_FOR_CUSTOMER", "RESOLVED", "CLOSED"];
      const [recent, ...counts] = await Promise.all([
        listManagerTickets(workspaceId, { page: 1, limit: 8 }),
        ...statuses.map((status) => listManagerTickets(workspaceId, { page: 1, limit: 1, status })),
      ]);
      return {
        recent: recent.data,
        total: counts.reduce((total, result) => total + result.meta.total, 0),
        byStatus: statuses.map((status, index) => ({ status, count: counts[index].meta.total })),
      };
    },
    enabled: !!workspaceId,
    retry: false,
  });
}

export function useGlobalManagerArticles(workspaceId: string | undefined) {
  return useInfiniteQuery({
    queryKey: globalManagerKeys.articles(workspaceId ?? ""),
    queryFn: ({ pageParam }) => {
      if (!workspaceId) throw new Error("A workspace must be selected to load articles.");
      return listManagerArticles(workspaceId, pageParam);
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: !!workspaceId,
    retry: false,
  });
}

export function useUpdateGlobalManagerTicketStatus(workspaceId: string, ticketId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: TicketStatus) => updateManagerTicketStatus(workspaceId, ticketId, status),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["global-manager", "ticket", workspaceId, ticketId] }),
        queryClient.invalidateQueries({ queryKey: ["global-manager", "tickets", workspaceId] }),
        queryClient.invalidateQueries({ queryKey: globalManagerKeys.overview(workspaceId) }),
      ]);
    },
  });
}
