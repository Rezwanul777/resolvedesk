/**
 * MOCK bKASH PAYMENTS (frontend only). Stored in localStorage.
 * The real flow: the backend creates the bKash payment (it holds the bKash keys), the person pays on
 * bKash's own page, bKash calls the backend back, the backend checks the result with bKash and only then
 * activates the business. The frontend never decides that a payment worked. It only shows what the
 * backend says. mockBkashFinish() below stands in for "bKash page + callback" and exists only here.
 */
import { ApiError } from "@/lib/api-client";
import { requireUser } from "@/lib/tickets-mock";
import { activateWorkspaceAfterPayment, findWorkspaceById, isManagerOf } from "@/lib/workspaces-mock";
import { BillingInfo, MOCK_SETUP_FEE_BDT, Payment, StartPaymentResult } from "@/types/payment";



type Stored = Payment & { idempotencyKey: string; payerId: string };

const KEY = "resolvedesk.payments";
const wait = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms));

function read(): Stored[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Stored[];
  } catch {
    /* fall through */
  }
  return [];
}
const write = (all: Stored[]) => window.localStorage.setItem(KEY, JSON.stringify(all));
function strip(stored: Stored): Payment {
  const payment: Partial<Stored> = { ...stored };
  delete payment.idempotencyKey;
  delete payment.payerId;
  return payment as Payment;
}

/** POST /payments/bkash/create  { workspaceId }  Idempotency-Key header */
export async function startPayment(workspaceId: string, idempotencyKey: string): Promise<StartPaymentResult> {
  await wait();
  const user = await requireUser();
  if (!isManagerOf(workspaceId, user.id)) {
    throw new ApiError("Forbidden. You don't have permission to access this resource.", { status: 403, code: "FORBIDDEN" });
  }
  const workspace = findWorkspaceById(workspaceId);
  if (!workspace) throw new ApiError("Business not found.", { status: 404 });
  if (workspace.status !== "PENDING_PAYMENT") {
    throw new ApiError("The setup fee is already paid.", { status: 409, code: "ALREADY_PAID" });
  }
  const all = read();
  const same = all.find((p) => p.idempotencyKey === idempotencyKey);
  if (same) return { paymentId: same.id, redirectUrl: `/pay/${same.id}` };
  const payment: Stored = {
    id: crypto.randomUUID(), workspaceId, workspaceName: workspace.name, workspaceSlug: workspace.slug, provider: "BKASH",
    amount: MOCK_SETUP_FEE_BDT, currency: "BDT", status: "PENDING", trxId: null, createdAt: new Date().toISOString(), paidAt: null,
    failureReason: null, idempotencyKey, payerId: user.id,
  };
  all.push(payment);
  write(all);
  return { paymentId: payment.id, redirectUrl: `/pay/${payment.id}` };
}

/** GET /payments/:id  (the payer or a Manager of that business) */
export async function getPayment(id: string): Promise<Payment> {
  await wait(250);
  const user = await requireUser();
  const found = read().find((p) => p.id === id);
  if (!found || (found.payerId !== user.id && !isManagerOf(found.workspaceId, user.id))) {
    throw new ApiError("Payment not found.", { status: 404, code: "PAYMENT_NOT_FOUND" });
  }
  return strip(found);
}

/** GET /workspaces/:wid/billing */
export async function getBilling(workspaceId: string): Promise<BillingInfo> {
  await wait(250);
  const user = await requireUser();
  if (!isManagerOf(workspaceId, user.id)) {
    throw new ApiError("Forbidden. You don't have permission to access this resource.", { status: 403, code: "FORBIDDEN" });
  }
  const all = read().filter((p) => p.workspaceId === workspaceId);
  const paid = all.find((p) => p.status === "SUCCEEDED");
  const latest = paid ?? all.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
  // A business with no payment row that is already ACTIVE was created by the super admin: no fee.
  const workspace = findWorkspaceById(workspaceId);
  return { required: workspace?.status === "PENDING_PAYMENT" || !!latest, payment: latest ? strip(latest) : null };
}

/** MOCK ONLY: what bKash's page and the backend callback would do. Not part of the real contract. */
export async function mockBkashFinish(id: string, outcome: "pay" | "cancel" | "fail"): Promise<Payment> {
  await wait(700);
  const user = await requireUser();
  const all = read();
  const payment = all.find((p) => p.id === id);
  if (!payment || payment.payerId !== user.id) throw new ApiError("Payment not found.", { status: 404 });
  if (payment.status !== "PENDING") return strip(payment);
  if (outcome === "pay") {
    payment.status = "SUCCEEDED";
    payment.trxId = `BK${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
    payment.paidAt = new Date().toISOString();
    activateWorkspaceAfterPayment(payment.workspaceId, user.name);
  } else if (outcome === "cancel") {
    payment.status = "CANCELLED";
    payment.failureReason = "You cancelled the payment on bKash.";
  } else {
    payment.status = "FAILED";
    payment.failureReason = "bKash could not take the money. Check your balance and PIN, then try again.";
  }
  write(all);
  return strip(payment);
}
