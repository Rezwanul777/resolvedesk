import CustomerTicketDetails from "@/components/customers/tickets/CustomerTicketDetails";

type Props = {
  params: Promise<{ ticketId: string }>;
};

export default async function TicketDetailsPage({ params }: Props) {
  const { ticketId } = await params;

  return <CustomerTicketDetails ticketId={ticketId} />;
}
