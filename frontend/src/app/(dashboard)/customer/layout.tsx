import type { ReactNode } from "react";
import DashboardShell from "@/components/shared-dashboard/DashboardShell";

export default function CustomerLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <DashboardShell role="customer">
      {children}
    </DashboardShell>
  );
}