
import { ManagerUnavailable } from "@/components/manager/global-manager-workspace";

export default function AgentDetailsPage() {
  return <ManagerUnavailable title="Agent details unavailable" description="The backend does not provide manager-authorized staff profile or workload data." />;
}
