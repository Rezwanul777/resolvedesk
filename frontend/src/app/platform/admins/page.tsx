import type { Metadata } from "next";
import { PlatformAdmins } from "@/components/platform/platform-admins";
import { PageShell } from "@/components/ui/page-shell";

export const metadata: Metadata = { title: "Platform admins | ResolveDesk platform" };

export default function Page() {
  return (
    <PageShell>
      <PlatformAdmins />
    </PageShell>
  );
}