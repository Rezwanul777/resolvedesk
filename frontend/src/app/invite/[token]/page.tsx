import { Suspense } from "react";

import { InviteAccept } from "@/components/invite/invite-accept";

async function Content({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <InviteAccept token={token} />;
}

export default function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-secondary" />}>
      <Content params={params} />
    </Suspense>
  );
}