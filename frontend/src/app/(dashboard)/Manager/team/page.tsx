
import { Users, UserCheck, Ticket, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import ManagerListPage from "@/components/manager/pages/ManagerListPage";

const stats = [
  { title: "Total Agents", value: "24", description: "Registered agents", icon: Users },
  { title: "Active Agents", value: "18", description: "Currently active", icon: UserCheck },
  { title: "Assigned Tickets", value: "248", description: "Across all agents", icon: Ticket },
  { title: "Resolved Tickets", value: "892", description: "By support team", icon: CheckCircle2 },
];

const rows = [
  { id: "AG-001", name: "Sarah Wilson", detail: "Technical Support · 24 assigned", status: "Active", href: "/manager/team/AG-001" },
  { id: "AG-002", name: "David Lee", detail: "Billing Support · 19 assigned", status: "Active", href: "/manager/team/AG-002" },
  { id: "AG-003", name: "Michael Scott", detail: "General Support · 16 assigned", status: "Inactive", href: "/manager/team/AG-003" },
];

export default function ManagerTeamPage() {
  return (
    <ManagerListPage
      title="Team Management"
      description="Manage agents, teams and support workload."
      action={<Button className="bg-blue-950 hover:bg-blue-900">Invite Agent</Button>}
      stats={stats}
      rows={rows}
      searchPlaceholder="Search agent name or ID..."
    />
  );
}
