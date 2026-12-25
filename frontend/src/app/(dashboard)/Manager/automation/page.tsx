
import { Workflow, Zap, GitBranch, Bell } from "lucide-react";
import ManagerListPage from "@/components/manager/pages/ManagerListPage";

const stats = [
  { title: "Total Rules", value: "12", description: "Configured automation rules", icon: Workflow },
  { title: "Active Rules", value: "9", description: "Currently enabled", icon: Zap },
  { title: "Routing Rules", value: "5", description: "Automatic assignment", icon: GitBranch },
  { title: "Alert Rules", value: "4", description: "Automated notifications", icon: Bell },
];

const rows = [
  { id: "AUTO-001", name: "High Priority Escalation", detail: "Escalate when SLA is at risk", status: "Active" },
  { id: "AUTO-002", name: "Billing Ticket Routing", detail: "Assign billing tickets to billing team", status: "Active" },
  { id: "AUTO-003", name: "Customer Reply Notification", detail: "Notify assigned agent on customer reply", status: "Active" },
  { id: "AUTO-004", name: "Resolved Ticket Reminder", detail: "Send follow-up notification", status: "Inactive" },
];

export default function AutomationPage() {
  return (
    <ManagerListPage
      title="Automation"
      description="Manage automatic ticket routing, escalation and notifications."
      rows={rows}
      stats={stats}
      searchPlaceholder="Search automation rules..."
    />
  );
}
