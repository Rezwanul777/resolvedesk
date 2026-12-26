
import AdminPageHeader from "@/components/admin/shared/AdminPageHeader";
import AdminOnly from "@/components/admin/shared/AdminOnly";
import AdminUnavailable from "@/components/admin/shared/AdminUnavailable";

export default function TicketsPage() {
  return (
    <AdminOnly>
      <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
        <AdminPageHeader
          title="All Tickets"
          description="Global ticket administration is not available yet."
        />
        <AdminUnavailable feature="Global ticket listing, details, and replies" />
      </div>
    </AdminOnly>
  );
}
