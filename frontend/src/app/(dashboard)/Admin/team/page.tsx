
import AdminPageHeader from "@/components/admin/shared/AdminPageHeader";
import AdminOnly from "@/components/admin/shared/AdminOnly";
import AdminUnavailable from "@/components/admin/shared/AdminUnavailable";
import TeamTable from "@/components/admin/team/TeamTable";

export default function TeamPage() {
  return (
    <AdminOnly>
      <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
        <AdminPageHeader
          title="Agents"
          description="Agent accounts loaded from the platform admin API."
        />
        <div className="mb-6">
          <AdminUnavailable feature="Inviting agents and viewing team workload" />
        </div>
        <TeamTable />
      </div>
    </AdminOnly>
  );
}
