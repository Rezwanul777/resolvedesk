
import AdminPageHeader from "@/components/admin/shared/AdminPageHeader";
import AdminOnly from "@/components/admin/shared/AdminOnly";
import AdminUnavailable from "@/components/admin/shared/AdminUnavailable";
import DashboardStats from "@/components/dashboard/DashboardStats";

export default function DashboardPage() {
  return (
    <AdminOnly>
      <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
        <AdminPageHeader
          title="Dashboard"
          description="Live user totals from the platform admin API."
        />
        <DashboardStats />
        <div className="mt-6">
          <AdminUnavailable feature="Ticket activity, SLA, and recent ticket data" />
        </div>
      </div>
    </AdminOnly>
  );
}
