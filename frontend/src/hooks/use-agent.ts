"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  changeStaffTicket,
  deleteMySavedReply,
  getSavedReplies,
  saveMySavedReply,
  getStaff,
  decideAi,
  decidePriorityRequest,
  getAi,
  listPriorityRequests,
  requestAi,
  getStaffTicket,
  listStaffTickets,
  sendStaffMessage,
} from "@/lib/agent-api";
import { ticketKeys } from "@/hooks/use-tickets";
import type { StaffListQuery } from "@/types/agent";
import type { AiDecision } from "@/types/ai";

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

export function useSaveMyReply(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id?: string; title: string; body: string }) => saveMySavedReply(workspaceId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: agentKeys.saved(workspaceId) }),
  });
}

export function useDeleteMyReply(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteMySavedReply(workspaceId, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: agentKeys.saved(workspaceId) }),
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

export const aiKeys = {
  ticket: (wid: string, tid: string) => ["ai", wid, tid] as const,
  requests: (wid: string) => ["ai", "priority-requests", wid] as const,
};

/** The AI priority suggestion of a ticket. While it is running it checks again every 1.5 seconds. */
export function useAi(workspaceId: string | undefined, ticketId: string, enabled: boolean) {
  return useQuery({
    queryKey: aiKeys.ticket(workspaceId ?? "", ticketId),
    queryFn: () => getAi(workspaceId!, ticketId),
    enabled: enabled && !!workspaceId,
    retry: false,
    refetchInterval: (q) => (q.state.data?.item?.state === "QUEUED_OR_RUNNING" ? 1500 : false),
  });
}

export function useRequestAi(workspaceId: string, ticketId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => requestAi(workspaceId, ticketId, crypto.randomUUID()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: aiKeys.ticket(workspaceId, ticketId) }),
  });
}

export function useDecideAi(workspaceId: string, ticketId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: { decision: AiDecision; expectedVersion: number }) =>
      decideAi({ workspaceId, ticketId, ...v }),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: aiKeys.ticket(workspaceId, ticketId) });
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function usePriorityRequests(workspaceId: string | undefined) {
  return useQuery({
    queryKey: aiKeys.requests(workspaceId ?? ""),
    queryFn: () => listPriorityRequests(workspaceId!),
    enabled: !!workspaceId,
  });
}

export function useDecidePriorityRequest(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; decision: "confirm" | "reject" }) => decidePriorityRequest(workspaceId, v.id, v.decision),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["ai"] });
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: ["manager"] });
    },
  });
}