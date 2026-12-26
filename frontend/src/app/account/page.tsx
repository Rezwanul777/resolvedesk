import type { Metadata } from "next";

import { AccountPage } from "@/components/account/account-page";
import { PageShell } from "@/components/ui/page-shell";


export const metadata: Metadata = { title: "Your account | ResolveDesk" };

export default function Page() {
  return (
    <PageShell>
      <AccountPage />
    </PageShell>
  );
}