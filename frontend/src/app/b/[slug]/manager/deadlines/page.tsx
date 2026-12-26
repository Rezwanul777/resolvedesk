import { Suspense } from "react";

import { ManagerDeadlines } from "@/components/manager/manager-deadlines";

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ManagerDeadlines slug={slug} />;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-secondary" />}>
      <Content params={params} />
    </Suspense>
  );
}