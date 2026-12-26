import type { Metadata } from "next";


import { PlatformOverviewPage } from "@/components/platform/platform-overview";
import { PageShell } from "@/components/ui/page-shell";

export const metadata: Metadata = { title: "Platform overview | ResolveDesk" };

export default function Page() {
  return (
    <PageShell>
      <PlatformOverviewPage />
    </PageShell>
  );
}