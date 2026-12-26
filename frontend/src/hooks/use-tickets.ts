"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { notificationKeys } from "@/hooks/use-notifications";
import { listCustomerAttachments } from "@/lib/customer-features-api";
import { createTicket, getCategories, getTicket, listTickets, rateTicket, reopenTicket, sendMessage } from "@/lib/tickets-api";
import type { TicketListQuery } from "@/types/ticket";

export const ticketKeys = {
  all: ["tickets"] as const,
  categories: (workspaceId: string) => ["tickets", "categories", workspaceId] as const,
  list: (workspaceId: string, query: TicketListQuery) =>
    ["tickets", "list", workspaceId, query] as const,
  detail: (workspaceId: string, ticketId: string) => ["tickets", "detail", workspaceId, ticketId] as const,
  attachments: (
    workspaceId: string,
    query: { page: number; limit: number; search?: string; type?: "image" | "pdf" },
  ) => ["tickets", "attachments", workspaceId, query] as const,
};

export function useCategories(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ticketKeys.categories(workspaceId ?? ""),
    queryFn: () => getCategories(workspaceId!),
    enabled: !!workspaceId,
  });
}

export function useTickets(workspaceId: string | undefined, query: TicketListQuery) {
  return useQuery({
    queryKey: ticketKeys.list(workspaceId ?? "", query),
    queryFn: () => listTickets(workspaceId!, query),
    enabled: !!workspaceId,
  });
}

export function useTicket(workspaceId: string | undefined, ticketId: string, pollInterval?: number) {
  return useQuery({
    queryKey: ticketKeys.detail(workspaceId ?? "", ticketId),
    queryFn: () => getTicket(workspaceId!, ticketId),
    enabled: !!workspaceId && !!ticketId,
    retry: false,
    ...(pollInterval ? { refetchInterval: pollInterval } : {}),
  });
}

export function useCustomerAttachments(
  workspaceId: string | undefined,
  query: { page: number; limit: number; search?: string; type?: "image" | "pdf" },
) {
  return useQuery({
    queryKey: ticketKeys.attachments(workspaceId ?? "", query),
    queryFn: () => listCustomerAttachments(workspaceId!, query),
    enabled: !!workspaceId,
    staleTime: 30_000,
  });
}

export function useCreateTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTicket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendMessage,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useRateTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: rateTicket,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ticketKeys.all }),
  });
}

export function useReopenTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reopenTicket,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ticketKeys.all });
      await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}