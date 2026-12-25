import { Suspense } from "react";

import { ManagerSavedReplies } from "@/components/manager/manager-saved-replies";

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ManagerSavedReplies slug={slug} />;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-secondary" />}>
      <Content params={params} />
    </Suspense>
  );
}