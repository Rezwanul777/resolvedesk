import { Suspense } from "react";

import { MyTickets } from "@/components/tickets/my-tickets";
import { PageShell } from "@/components/ui/page-shell";

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <MyTickets slug={slug} />;
}

export default function MyTicketsPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <PageShell>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-secondary" />}>
        <Content params={params} />
      </Suspense>
    </PageShell>
  );
}