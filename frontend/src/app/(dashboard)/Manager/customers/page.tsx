
import { ManagerUnavailable } from "@/components/manager/global-manager-workspace";

export default function ManagerCustomersPage() {
  return (
    <ManagerUnavailable
      title="Customers"
      description="The backend has no manager-authorized customer directory or customer-detail endpoint. Platform-admin user APIs are intentionally not used for manager access."
    />
  );
}
