
import { Clock3, ShieldCheck, AlertTriangle, Timer } from "lucide-react";
import ManagerListPage from "@/components/manager/pages/ManagerListPage";

const stats = [
  { title: "Active Policies", value: "4", description: "Configured SLA policies", icon: ShieldCheck },
  { title: "On Track", value: "186", description: "Within SLA target", icon: Clock3 },
  { title: "At Risk", value: "42", description: "Approaching deadline", icon: AlertTriangle },
  { title: "Breached", value: "20", description: "Exceeded SLA target", icon: Timer },
];

const rows = [
  { id: "SLA-001", name: "Urgent Priority", detail: "First response: 1 hour · Resolution: 4 hours", status: "Active" },
  { id: "SLA-002", name: "High Priority", detail: "First response: 2 hours · Resolution: 8 hours", status: "Active" },
  { id: "SLA-003", name: "Normal Priority", detail: "First response: 8 hours · Resolution: 24 hours", status: "Active" },
  { id: "SLA-004", name: "Low Priority", detail: "First response: 24 hours · Resolution: 72 hours", status: "Active" },
];

export default function SlaPage() {
  return (
    <ManagerListPage
      title="SLA Management"
      description="Configure service-level policies and monitor ticket deadlines."
      stats={stats}
      rows={rows}
      searchPlaceholder="Search SLA policies..."
    />
  );
}
