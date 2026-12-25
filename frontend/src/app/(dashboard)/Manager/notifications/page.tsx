
import { ManagerUnavailable } from "@/components/manager/global-manager-workspace";

export default function NotificationsPage() {
  return (
    <ManagerUnavailable
      title="Notifications"
      description="The backend has no notification list or read-state endpoints, so this page does not display demo notification data."
    />
  );
}
