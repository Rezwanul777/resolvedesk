import type { Metadata } from "next";
import { Suspense } from "react";

import { PageShell } from "@/components/ui/page-shell";
import { PayPage } from "@/components/payment/pay-page";

export const metadata: Metadata = { title: "Setup fee | ResolveDesk" };

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PayPage paymentId={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <PageShell>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-secondary" />}>
        <Content params={params} />
      </Suspense>
    </PageShell>
  );
}