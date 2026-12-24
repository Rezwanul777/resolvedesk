import { Suspense } from "react";

import { AgentTicket } from "@/components/agent/agent-ticket";
import { PageShell } from "@/components/ui/page-shell";


async function Content({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  return <AgentTicket slug={slug} ticketId={id} />;
}

export default function AgentTicketPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  return (
    <PageShell>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-secondary" />}>
        <Content params={params} />
      </Suspense>
    </PageShell>
  );
}