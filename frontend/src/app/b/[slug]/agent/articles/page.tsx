import { Suspense } from "react";

import { AgentArticles } from "@/components/manager/manager-articles";

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <AgentArticles slug={slug} />;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-secondary" />}>
      <Content params={params} />
    </Suspense>
  );
}