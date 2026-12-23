import type { Metadata } from "next";
import { CreateBusinessCard } from "@/components/workspace/create-business-card";
import { PageShell } from "@/components/ui/page-shell";

export const metadata: Metadata = { title: "Create your business | ResolveDesk" };

export default function CreateBusinessPage() {
  return (
    <PageShell>
      <CreateBusinessCard />
    </PageShell>
  );
}