import { Suspense } from "react";

import { AgentInbox } from "@/components/agent/agent-inbox";
import { PageShell } from "@/components/ui/page-shell";


async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <AgentInbox slug={slug} />;
}

export default function AgentInboxPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <PageShell>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-secondary" />}>
        <Content params={params} />
      </Suspense>
    </PageShell>
  );
}