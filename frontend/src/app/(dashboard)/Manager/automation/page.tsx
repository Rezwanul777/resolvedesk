
import { ManagerUnavailable } from "@/components/manager/global-manager-workspace";

export default function AutomationPage() {
  return (
    <ManagerUnavailable
      title="Automation"
      description="This page is not connected because the backend has no automation rule model or management endpoints."
    />
  );
}
