"use client";

import { useRouter } from "next/navigation";

import { useStartPayment } from "@/hooks/use-payments";

/** Starts a bKash payment and sends the browser to the page where the person pays. */
export function usePayNow() {
  const router = useRouter();
  const start = useStartPayment();
  function payNow(workspaceId: string) {
    start.mutate(workspaceId, {
      onSuccess: ({ redirectUrl }) => {
        // In the mock this is one of our own pages. With the real backend it is bKash's address.
        if (redirectUrl.startsWith("/")) router.push(redirectUrl);
        else window.location.assign(redirectUrl);
      },
    });
  }
  return { payNow, pending: start.isPending || start.isSuccess, error: start.isError ? start.error.message : null };
}