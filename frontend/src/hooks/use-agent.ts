"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  changeStaffTicket,
  getSavedReplies,
  getStaff,
  getAiSuggestion,
  getStaffTicket,
  listStaffTickets,
  sendStaffMessage,
} from "@/lib/agent-api";
import { ticketKeys } from "@/hooks/use-tickets";
import type { StaffListQuery } from "@/types/agent";

// All keys start with "tickets", so a change anywhere refreshes the customer screens too.
export const agentKeys = {
  list: (workspaceId: string, query: StaffListQuery) => ["tickets", "staff-list", workspaceId, query] as const,
  detail: (workspaceId: string, ticketId: string) => ["tickets", "staff-detail", workspaceId, ticketId] as const,
  staff: (workspaceId: string) => ["tickets", "staff", workspaceId] as const,
  saved: (workspaceId: string) => ["tickets", "saved-replies", workspaceId] as const,
};

export function useStaffTickets(workspaceId: string | undefined, query: StaffListQuery) {
  return useQuery({
    queryKey: agentKeys.list(workspaceId ?? "", query),
    queryFn: () => listStaffTickets(workspaceId!, query),
    enabled: !!workspaceId,
  });
}

export function useStaffTicket(workspaceId: string | undefined, ticketId: string) {
  return useQuery({
    queryKey: agentKeys.detail(workspaceId ?? "", ticketId),
    queryFn: () => getStaffTicket(workspaceId!, ticketId),
    enabled: !!workspaceId,
    retry: false,
  });
}

export function useStaffMembers(workspaceId: string | undefined) {
  return useQuery({
    queryKey: agentKeys.staff(workspaceId ?? ""),
    queryFn: () => getStaff(workspaceId!),
    enabled: !!workspaceId,
  });
}

export function useSavedReplies(workspaceId: string | undefined) {
  return useQuery({
    queryKey: agentKeys.saved(workspaceId ?? ""),
    queryFn: () => getSavedReplies(workspaceId!),
    enabled: !!workspaceId,
  });
}

export function useSendStaffMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendStaffMessage,
    // After a conflict the screen must reload, so refresh on error too.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ticketKeys.all }),
  });
}

export function useChangeStaffTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: changeStaffTicket,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ticketKeys.all }),
  });
}

/** Asks for an AI suggestion when the person presses the button. Nothing is stored or sent. */
export function useAiSuggestion() {
  return useMutation({ mutationFn: (v: { workspaceId: string; ticketId: string }) => getAiSuggestion(v.workspaceId, v.ticketId) });
}