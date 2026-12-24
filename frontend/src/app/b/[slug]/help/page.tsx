import { Suspense } from "react";

import { HelpCenter } from "@/components/help/help-center";
import { PageShell } from "@/components/ui/page-shell";


async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <HelpCenter slug={slug} />;
}

export default function HelpPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <PageShell>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-secondary" />}>
        <Content params={params} />
      </Suspense>
    </PageShell>
  );
}