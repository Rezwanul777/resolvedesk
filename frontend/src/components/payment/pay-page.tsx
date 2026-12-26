"use client";

import Link from "next/link";
import { CircleCheck, Loader2, TriangleAlert } from "lucide-react";

import { usePayNow } from "@/components/payment/use-pay-now";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useMockBkashFinish, usePayment } from "@/hooks/use-payments";
import { useRequireUser } from "@/hooks/use-require-user";
import { formatTaka, PAYMENT_STATUS_LABEL } from "@/types/payment";

/**
 * Where the person lands for a payment. With the real backend, bKash sends them back here after they paid,
 * and this page shows the result. In the demo the "bKash" box below stands in for bKash's own page.
 */
export function PayPage({ paymentId }: { paymentId: string }) {
  const { user, isPending } = useRequireUser();
  const payment = usePayment(paymentId);
  const finish = useMockBkashFinish(paymentId);
  const again = usePayNow();

  if (isPending || !user || payment.isPending) return <div className="h-64 animate-pulse rounded-xl bg-secondary" aria-label="Loading" />;
  if (payment.isError) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 p-6" role="alert">
          <h1 className="text-2xl font-bold">We could not find this payment</h1>
          <Button asChild variant="outline"><Link href="/businesses">Go to my businesses</Link></Button>
        </CardContent>
      </Card>
    );
  }
  const p = payment.data;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
      <h1 className="text-[28px] font-bold leading-tight">Setup fee for {p.workspaceName}</h1>
      <Card>
        <CardContent className="flex flex-col gap-3 p-6">
          <p className="text-[15px] text-muted-foreground">
            One payment, paid once. There are no plans and no limits. Your customers can reach you as soon as it is paid.
          </p>
          <p className="text-3xl font-bold" aria-label={`Amount ${p.amount} taka`}>{formatTaka(p.amount)}</p>
          <p className="text-sm text-muted-foreground">Status: <strong role="status">{PAYMENT_STATUS_LABEL[p.status]}</strong></p>

          {p.status === "SUCCEEDED" && (
            <div className="flex flex-col gap-3 rounded-md border border-green-200 bg-green-50 p-4 text-green-900">
              <p className="flex items-center gap-2 font-semibold"><CircleCheck className="size-5" aria-hidden="true" /> Payment received. Your business is active.</p>
              <p className="text-sm">bKash transaction number: <strong>{p.trxId}</strong></p>
              <div className="flex flex-wrap gap-2">
                <Button asChild><Link href={`/b/${p.workspaceSlug}/manager`}>Set up your business</Link></Button>
                <Button asChild variant="outline"><Link href={`/b/${p.workspaceSlug}`}>Open customer page</Link></Button>
              </div>
            </div>
          )}

          {(p.status === "FAILED" || p.status === "CANCELLED") && (
            <div role="alert" className="flex flex-col gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-destructive">
              <p className="flex items-start gap-2 font-semibold"><TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" /> {p.failureReason ?? "The payment did not go through."}</p>
              <p className="text-sm">You were not charged by ResolveDesk. Your business is saved and waiting.</p>
              {again.error && <p className="text-sm">{again.error}</p>}
              <div>
                <Button disabled={again.pending} onClick={() => again.payNow(p.workspaceId)}>
                  {again.pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />} Try again
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {p.status === "PENDING" && (
        <Card className="border-2 border-dashed border-pink-300">
          <CardContent className="flex flex-col gap-3 p-6">
            <h2 className="text-lg font-bold text-pink-700">bKash (demo)</h2>
            <p className="text-sm text-muted-foreground">
              This box stands in for bKash&apos;s own page. With the real backend you are sent to bKash instead and this box does not exist.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button disabled={finish.isPending} onClick={() => finish.mutate("pay")}>
                {finish.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />} Pay {formatTaka(p.amount)}
              </Button>
              <Button variant="outline" disabled={finish.isPending} onClick={() => finish.mutate("fail")}>Simulate a failure</Button>
              <Button variant="ghost" disabled={finish.isPending} onClick={() => finish.mutate("cancel")}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}