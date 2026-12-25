import { Suspense } from "react";

import { ManagerMembers } from "@/components/manager/manager-members";

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ManagerMembers slug={slug} />;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-secondary" />}>
      <Content params={params} />
    </Suspense>
  );
}