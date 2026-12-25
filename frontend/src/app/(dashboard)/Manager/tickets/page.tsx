
import { Ticket, Clock3, CheckCircle2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import ManagerListPage from "@/components/manager/pages/ManagerListPage";

const stats = [
  { title: "Total Tickets", value: "1,284", description: "All workspace tickets", icon: Ticket },
  { title: "Open Tickets", value: "248", description: "Need attention", icon: Clock3 },
  { title: "Resolved", value: "892", description: "Successfully resolved", icon: CheckCircle2 },
  { title: "SLA Breached", value: "20", description: "Require follow-up", icon: AlertTriangle },
];

const rows = [
  { id: "RD-1024", name: "Payment confirmation issue", detail: "Alex Morgan · High priority", status: "In Progress", href: "/manager/tickets/RD-1024" },
  { id: "RD-1023", name: "Unable to access account", detail: "John Carter · Medium priority", status: "Open", href: "/manager/tickets/RD-1023" },
  { id: "RD-1022", name: "Order delivery delay", detail: "Emma Brown · Low priority", status: "Resolved", href: "/manager/tickets/RD-1022" },
  { id: "RD-1021", name: "Refund request", detail: "Olivia Smith · High priority", status: "Pending", href: "/manager/tickets/RD-1021" },
];

export default function ManagerTicketsPage() {
  return (
    <ManagerListPage
      title="All Tickets"
      description="Monitor, assign and manage customer support tickets."
      action={<Button className="bg-blue-950 hover:bg-blue-900">Export Tickets</Button>}
      stats={stats}
      rows={rows}
      searchPlaceholder="Search ticket ID, subject or customer..."
    />
  );
}
