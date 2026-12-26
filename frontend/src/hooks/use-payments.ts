"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getBilling, getPayment, mockBkashFinish, startPayment } from "@/lib/payments-api";

export const paymentKeys = {
  one: (id: string) => ["payments", id] as const,
  billing: (wid: string) => ["payments", "billing", wid] as const,
};

/** One payment. Checks again every 2 seconds while it is still waiting. */
export function usePayment(id: string) {
  return useQuery({
    queryKey: paymentKeys.one(id),
    queryFn: () => getPayment(id),
    retry: false,
    refetchInterval: (q) => (q.state.data?.status === "PENDING" ? 2000 : false),
  });
}

export function useBilling(workspaceId: string | undefined) {
  return useQuery({ queryKey: paymentKeys.billing(workspaceId ?? ""), queryFn: () => getBilling(workspaceId!), enabled: !!workspaceId });
}

/** Starts a payment and returns where to send the person. A new key per click is fine: one click, one payment. */
export function useStartPayment() {
  return useMutation({ mutationFn: (workspaceId: string) => startPayment(workspaceId, crypto.randomUUID()) });
}

export function useMockBkashFinish(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (outcome: "pay" | "cancel" | "fail") => mockBkashFinish(id, outcome),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["payments"] }).then(() => queryClient.invalidateQueries({ queryKey: ["workspaces"] })),
  });
}
