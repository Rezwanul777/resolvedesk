import type { ReactNode } from "react";
import DashboardShell from "@/components/shared-dashboard/DashboardShell";

export default function ManagerLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <DashboardShell role="manager">
      {children}
    </DashboardShell>
  );
}