import { Suspense } from "react";
import { BusinessPortal } from "@/components/workspace/business-portal";
import { PageShell } from "@/components/ui/page-shell";

// The address name comes from the URL (/b/northwind). Reading it is async, so it
// sits inside Suspense, which Next.js asks for when cacheComponents is on.
async function Portal({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <BusinessPortal slug={slug} />;
}

export default function BusinessPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <PageShell>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-secondary" />}>
        <Portal params={params} />
      </Suspense>
    </PageShell>
  );
}