
import type { ReactNode } from "react";
import DashboardShell from "@/components/shared-dashboard/DashboardShell";
import CustomerAccessGuard from "@/components/customers/shared/CustomerAccessGuard";

export default function CustomerLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <DashboardShell role="customer">
      <CustomerAccessGuard>{children}</CustomerAccessGuard>
    </DashboardShell>
  );
}
