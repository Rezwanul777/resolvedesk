
import { Users, UserCheck, UserPlus, Ticket } from "lucide-react";
import ManagerListPage from "@/components/manager/pages/ManagerListPage";

const stats = [
  { title: "Total Customers", value: "2,450", description: "Registered customers", icon: Users },
  { title: "Active Customers", value: "2,180", description: "Currently active", icon: UserCheck },
  { title: "New Customers", value: "128", description: "This month", icon: UserPlus },
  { title: "Total Requests", value: "4,820", description: "Customer tickets", icon: Ticket },
];

const rows = [
  { id: "CUS-001", name: "Alex Morgan", detail: "alex@example.com", status: "Active", href: "/manager/customers/CUS-001" },
  { id: "CUS-002", name: "John Carter", detail: "john@example.com", status: "Active", href: "/manager/customers/CUS-002" },
  { id: "CUS-003", name: "Emma Brown", detail: "emma@example.com", status: "Inactive", href: "/manager/customers/CUS-003" },
];

export default function ManagerCustomersPage() {
  return (
    <ManagerListPage
      title="Customers"
      description="View customer accounts and their support history."
      stats={stats}
      rows={rows}
      searchPlaceholder="Search customer name, ID or email..."
    />
  );
}
