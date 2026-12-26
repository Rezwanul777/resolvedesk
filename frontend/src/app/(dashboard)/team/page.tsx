
import { Users, UserCheck, UserX, TicketCheck } from "lucide-react";

import AdminPageHeader from "@/components/admin/shared/AdminPageHeader";
import StatCard from "@/components/admin/shared/StatCard";
import TeamTable from "@/components/admin/team/TeamTable";

export default function TeamPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <AdminPageHeader
        title="Agents & Teams"
        description="Manage support agents, teams and their workload."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Agents" value="24" change="+2" description="this month" icon={Users} />
        <StatCard title="Active Agents" value="20" change="+1" description="this month" icon={UserCheck} />
        <StatCard title="Inactive Agents" value="4" change="-1" description="this month" icon={UserX} positive={false} />
        <StatCard title="Resolved Tickets" value="656" change="+14.5%" description="this month" icon={TicketCheck} />
      </div>

      <div className="mt-6">
        <TeamTable />
      </div>
    </div>
  );
}
