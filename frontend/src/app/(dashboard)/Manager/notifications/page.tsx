
import { Bell, AlertTriangle, Ticket, Users } from "lucide-react";
import ManagerListPage from "@/components/manager/pages/ManagerListPage";

const stats = [
  { title: "Total Notifications", value: "128", description: "All notifications", icon: Bell },
  { title: "Unread", value: "12", description: "Need your attention", icon: AlertTriangle },
  { title: "Ticket Updates", value: "84", description: "Ticket activity alerts", icon: Ticket },
  { title: "Team Updates", value: "32", description: "Agent and team alerts", icon: Users },
];

const rows = [
  { id: "NOT-001", name: "SLA breach warning", detail: "Ticket RD-1024 · 10 minutes ago", status: "Unread" },
  { id: "NOT-002", name: "New ticket assigned", detail: "Ticket RD-1023 · 1 hour ago", status: "Unread" },
  { id: "NOT-003", name: "Agent joined workspace", detail: "Sarah Wilson · Yesterday", status: "Read" },
];

export default function NotificationsPage() {
  return (
    <ManagerListPage
      title="Notifications"
      description="Stay informed about ticket activity, SLA alerts and team updates."
      stats={stats}
      rows={rows}
      searchPlaceholder="Search notifications..."
    />
  );
}
