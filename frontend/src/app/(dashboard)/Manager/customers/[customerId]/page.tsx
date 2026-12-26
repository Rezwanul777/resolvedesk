
import { ManagerUnavailable } from "@/components/manager/global-manager-workspace";

export default function CustomerDetailsPage() {
  return <ManagerUnavailable title="Customer details unavailable" description="The backend does not provide manager-authorized customer detail data." />;
}
