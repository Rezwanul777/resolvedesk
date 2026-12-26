
import { ManagerUnavailable } from "@/components/manager/global-manager-workspace";

export default function SlaPage() {
  return (
    <ManagerUnavailable
      title="SLA Management"
      description="This page is not connected because the backend has no SLA policy, deadline, or compliance-reporting routes."
    />
  );
}
