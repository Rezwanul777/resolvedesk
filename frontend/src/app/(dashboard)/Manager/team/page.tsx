
import { ManagerUnavailable } from "@/components/manager/global-manager-workspace";

export default function ManagerTeamPage() {
  return (
    <ManagerUnavailable
      title="Team Management"
      description="This manager page cannot show or change real team data yet. The backend has no manager-authorized workspace members, teams, invite, or workload endpoints."
    />
  );
}
