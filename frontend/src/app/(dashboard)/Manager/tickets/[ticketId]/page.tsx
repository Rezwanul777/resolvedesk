
import { GlobalManagerTicketDetail } from "@/components/manager/global-manager-ticket-detail";

type Props = {
  params: Promise<{ ticketId: string }>;
};

export default async function TicketDetailsPage({ params }: Props) {
  const { ticketId } = await params;

  return <GlobalManagerTicketDetail ticketId={ticketId} />;
}
