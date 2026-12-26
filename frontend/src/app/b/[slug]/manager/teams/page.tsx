import { Suspense } from "react";

import { ManagerTeams } from "@/components/manager/manager-teams";

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ManagerTeams slug={slug} />;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-secondary" />}>
      <Content params={params} />
    </Suspense>
  );
}