"use client";

import { useRouter } from "next/navigation";

import { Card, CardContent } from "@/components/ui/card";
import { CreateBusinessForm } from "@/components/workspace/create-business-form";
import { usePayNow } from "@/components/payment/use-pay-now";
import { useRequireUser } from "@/hooks/use-require-user";
import { formatTaka, MOCK_SETUP_FEE_BDT } from "@/types/payment";

/** Self-service: a signed-in person creates their own business and becomes its Manager. */
export function CreateBusinessCard() {
  const router = useRouter();
  const { user, isPending } = useRequireUser();
  const pay = usePayNow();

  if (isPending || !user) {
    return <div className="h-64 animate-pulse rounded-xl bg-secondary" aria-label="Loading" />;
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-[30px] font-bold leading-tight">Create your business</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
          You will be the Manager. Customers reach you through your own link. Creating a business costs a one-time setup fee of {formatTaka(MOCK_SETUP_FEE_BDT)}, paid with bKash. There are no plans and no limits.
        </p>
      </div>
      <Card>
        <CardContent className="p-6">
          {pay.error && <p role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-destructive">Your business was created but we could not start the payment: {pay.error}. Open it from &quot;My businesses&quot; and pay there.</p>}
          {pay.pending && <p role="status" className="mb-4 text-sm font-semibold">Taking you to payment…</p>}
          <CreateBusinessForm
            mode="self"
            onCreated={(workspace) => pay.payNow(workspace.id)}
            onCancel={() => router.push("/businesses")}
          />
        </CardContent>
      </Card>
    </div>
  );
}