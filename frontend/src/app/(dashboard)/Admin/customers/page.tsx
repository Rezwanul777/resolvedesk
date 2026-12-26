
import AdminPageHeader from "@/components/admin/shared/AdminPageHeader";
import AdminOnly from "@/components/admin/shared/AdminOnly";
import CustomersTable from "@/components/customers/CustomersTable";

export default function CustomersPage() {
  return (
    <AdminOnly>
      <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
        <AdminPageHeader
          title="Customers"
          description="Customer accounts loaded from the platform admin API."
        />
        <CustomersTable />
      </div>
    </AdminOnly>
  );
}
