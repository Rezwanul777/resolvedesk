import type { Metadata } from "next";
import { PlatformAudit } from "@/components/platform/platform-audit";
import { PageShell } from "@/components/ui/page-shell";

export const metadata: Metadata = { title: "Audit log | ResolveDesk platform" };

export default function Page() {
  return (
    <PageShell>
      <PlatformAudit />
    </PageShell>
  );
}