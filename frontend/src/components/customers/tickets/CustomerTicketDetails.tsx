import CustomerUnavailable from "@/components/customers/shared/CustomerUnavailable";

export default function CustomerTicketDetails({ ticketId }: { ticketId: string }) {
  return (
    <CustomerUnavailable
      title={`Ticket ${ticketId} unavailable`}
      description="Ticket details require a workspace ID, but the backend does not expose a customer membership/workspace-list endpoint."
    />
  );
}
