import CustomerDetails from "@/components/customers/CustomerDetails";
import AdminOnly from "@/components/admin/shared/AdminOnly";

export default function CustomerDetailsPage() {
  return (
    <AdminOnly>
      <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
        <div className="mb-7">
          <h1 className="text-2xl font-extrabold text-slate-950">Customer Details</h1>
          <p className="mt-1 text-sm text-slate-600">
            Customer details are not available through the current admin API.
          </p>
        </div>
        <CustomerDetails />
      </div>
    </AdminOnly>
  );
}
