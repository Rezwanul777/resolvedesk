
import {
  ChartNoAxesCombined,
  Ticket,
  Clock3,
  Smile,
} from "lucide-react";
import ManagerListPage from "@/components/manager/pages/ManagerListPage";

const stats = [
  { title: "Total Tickets", value: "4,820", description: "This reporting period", icon: Ticket },
  { title: "Avg. Response", value: "2.4h", description: "Average first response", icon: Clock3 },
  { title: "Resolution Rate", value: "92.5%", description: "Tickets resolved", icon: ChartNoAxesCombined },
  { title: "Customer Satisfaction", value: "4.8/5", description: "Average CSAT score", icon: Smile },
];

const rows = [
  { id: "REP-001", name: "Ticket Volume Report", detail: "Monthly ticket volume", status: "Completed" },
  { id: "REP-002", name: "Agent Performance Report", detail: "Agent workload and resolution", status: "Completed" },
  { id: "REP-003", name: "SLA Compliance Report", detail: "Response and resolution targets", status: "Completed" },
  { id: "REP-004", name: "Customer Satisfaction Report", detail: "CSAT ratings and feedback", status: "Pending" },
];

export default function AnalyticsPage() {
  return (
    <ManagerListPage
      title="Analytics & Reports"
      description="Understand support performance, SLA compliance and customer satisfaction."
      stats={stats}
      rows={rows}
      searchPlaceholder="Search reports..."
    />
  );
}
