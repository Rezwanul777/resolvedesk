import { Suspense } from "react";
import { PageShell } from "@/components/ui/page-shell";
import { HelpCenter } from "@/components/help/help-centre";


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