
import ManagerDetailPage from "@/components/manager/pages/ManagerDetailPage";

type Props = {
  params: Promise<{ agentId: string }>;
};

export default async function AgentDetailsPage({ params }: Props) {
  const { agentId } = await params;

  return (
    <ManagerDetailPage
      title="Agent Details"
      description="Review agent profile and workload."
      id={agentId}
      type="Agent"
    />
  );
}
