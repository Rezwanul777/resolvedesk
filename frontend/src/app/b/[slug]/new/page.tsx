import { Suspense } from "react";


import { NewRequestForm } from "@/components/tickets/new-request-form";
import { PageShell } from "@/components/ui/page-shell";

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <NewRequestForm slug={slug} />;
}

export default function NewRequestPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <PageShell>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-secondary" />}>
        <Content params={params} />
      </Suspense>
    </PageShell>
  );
}