import { Suspense } from "react";


import { TicketConversation } from "@/components/tickets/ticket-conversation";
import { PageShell } from "@/components/ui/page-shell";

async function Content({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  return <TicketConversation slug={slug} ticketId={id} />;
}

export default function TicketPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  return (
    <PageShell>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-secondary" />}>
        <Content params={params} />
      </Suspense>
    </PageShell>
  );
}