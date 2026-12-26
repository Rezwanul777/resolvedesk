/**
 * The one-time setup fee for a business, paid with bKash by the owner who creates it.
 * There are no plans and no limits: a business is either waiting for payment or active.
 * The bKash keys and tokens live on the backend only. The frontend starts a payment and shows the result.
 */
export type PaymentStatus = "PENDING" | "SUCCEEDED" | "FAILED" | "CANCELLED";

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  PENDING: "Waiting for payment",
  SUCCEEDED: "Paid",
  FAILED: "Payment failed",
  CANCELLED: "Cancelled",
};

export type Payment = {
  id: string;
  workspaceId: string;
  workspaceName: string;
  workspaceSlug: string;
  provider: "BKASH";
  /** In taka. The backend decides the amount. This number is only for the demo. */
  amount: number;
  currency: "BDT";
  status: PaymentStatus;
  /** bKash's transaction number. Only set after a successful payment. */
  trxId: string | null;
  createdAt: string;
  paidAt: string | null;
  failureReason: string | null;
};

/** Where to send the person to pay. In the mock this is an in-app page; in real life it is bKash's own page. */
export type StartPaymentResult = { paymentId: string; redirectUrl: string };

/** What the Manager sees about the fee of one business. null means no fee (the super admin created it). */
export type BillingInfo = { required: boolean; payment: Payment | null };

export const MOCK_SETUP_FEE_BDT = 2000;

export function formatTaka(amount: number): string {
  return `৳${amount.toLocaleString("en-US")}`;
}