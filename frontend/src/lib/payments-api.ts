import { request } from "@/lib/api-client";
import { USE_MOCK_API } from "@/lib/auth-api";
import  { BillingInfo, Payment, StartPaymentResult } from "@/types/payment";
import * as mock from "@/lib/payments-mock";

/**
 * bKash setup-fee routes, relative to /api/v1. ASSUMED CONTRACT (see docs/backend-contract.md, stage 9).
 * The bKash app key, secret and token stay on the backend. The frontend never sees them.
 *
 *   POST /payments/bkash/create   { workspaceId }  Idempotency-Key header
 *                                 -> { paymentId, redirectUrl }  redirectUrl is bKash's own payment page
 *   (bKash redirects the person to the backend callback, which executes and checks the payment, activates the
 *    business, then redirects the browser to {FRONTEND}/pay/:paymentId)
 *   GET  /payments/:id            -> Payment (PENDING | SUCCEEDED | FAILED | CANCELLED)
 *   GET  /workspaces/:wid/billing -> { required, payment }  Manager only
 */
export function startPayment(workspaceId: string, idempotencyKey: string): Promise<StartPaymentResult> {
  if (USE_MOCK_API) return mock.startPayment(workspaceId, idempotencyKey);
  return request<StartPaymentResult>("/payments/bkash/create", {
    method: "POST",
    body: { workspaceId },
    headers: { "Idempotency-Key": idempotencyKey },
  });
}

export function getPayment(id: string): Promise<Payment> {
  if (USE_MOCK_API) return mock.getPayment(id);
  return request<Payment>(`/payments/${encodeURIComponent(id)}`);
}

export function getBilling(workspaceId: string): Promise<BillingInfo> {
  if (USE_MOCK_API) return mock.getBilling(workspaceId);
  return request<BillingInfo>(`/workspaces/${encodeURIComponent(workspaceId)}/billing`);
}

/** Mock only. With the real backend there is no such call: the person pays on bKash's page. */
export function mockBkashFinish(id: string, outcome: "pay" | "cancel" | "fail"): Promise<Payment> {
  return mock.mockBkashFinish(id, outcome);
}
