import type { Metadata } from "next";
import { MyBusinesses } from "@/components/workspace/my-businesses";
import { PageShell } from "@/components/ui/page-shell";

export const metadata: Metadata = { title: "My businesses | ResolveDesk" };

export default function BusinessesPage() {
  return (
    <PageShell>
      <MyBusinesses />
    </PageShell>
  );
}