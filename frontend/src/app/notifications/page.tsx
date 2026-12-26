import type { Metadata } from "next";

import { NotificationsPage } from "@/components/notifications/notifications-page";
import { PageShell } from "@/components/ui/page-shell";


export const metadata: Metadata = { title: "Notifications | ResolveDesk" };

export default function Page() {
  return (
    <PageShell>
      <NotificationsPage />
    </PageShell>
  );
}