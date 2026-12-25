import CustomerUnavailable from "@/components/customers/shared/CustomerUnavailable";

export default function MyTicketsTable() {
  return (
    <CustomerUnavailable
      title="My Tickets"
      description="Ticket APIs require a workspace ID, but the backend does not expose a customer membership/workspace-list endpoint. No demo ticket data is shown."
    />
  );
}
