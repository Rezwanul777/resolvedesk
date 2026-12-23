import type { Metadata } from "next";
import { PageShell } from "@/components/ui/page-shell";
import { PlatformBusinesses } from "@/components/platform/platform-businesses";

export const metadata: Metadata = { title: "Businesses | ResolveDesk platform" };

export default function PlatformBusinessesPage() {
  return (
    <PageShell>
      <PlatformBusinesses />
    </PageShell>
  );
}