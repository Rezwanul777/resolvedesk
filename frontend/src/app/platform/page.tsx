import type { Metadata } from "next";


import { PlatformOverviewPage } from "@/components/platform/platform-overview";

export const metadata: Metadata = { title: "Platform overview | ResolveDesk" };

export default function Page() {
  return (
    <PageShell>
      <PlatformOverviewPage />
    </PageShell>
  );
}