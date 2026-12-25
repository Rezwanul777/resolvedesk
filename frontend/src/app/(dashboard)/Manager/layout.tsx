import type { ReactNode } from "react";
import DashboardShell from "@/components/shared-dashboard/DashboardShell";
import { GlobalManagerWorkspaceProvider } from "@/components/manager/global-manager-workspace";

export default function ManagerLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <DashboardShell role="manager">
      <GlobalManagerWorkspaceProvider>{children}</GlobalManagerWorkspaceProvider>
    </DashboardShell>
  );
}