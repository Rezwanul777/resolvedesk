
import ManagerDetailPage from "@/components/manager/pages/ManagerDetailPage";

type Props = {
  params: Promise<{ ticketId: string }>;
};

export default async function TicketDetailsPage({ params }: Props) {
  const { ticketId } = await params;

  return (
    <ManagerDetailPage
      title="Ticket Details"
      description="Review ticket information and support activity."
      id={ticketId}
      type="Ticket"
    />
  );
}
