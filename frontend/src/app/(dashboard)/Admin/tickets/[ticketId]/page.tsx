
import AdminOnly from "@/components/admin/shared/AdminOnly";
import AdminUnavailable from "@/components/admin/shared/AdminUnavailable";

export default function TicketDetailsPage() {
  return <AdminOnly><AdminUnavailable feature="Global admin ticket details" /></AdminOnly>;
}
