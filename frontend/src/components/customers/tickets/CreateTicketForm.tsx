import CustomerUnavailable from "@/components/customers/shared/CustomerUnavailable";

export default function CreateTicketForm() {
  return (
    <CustomerUnavailable
      title="Ticket creation unavailable"
      description="The backend accepts ticket creation for a workspace, but this customer dashboard cannot determine which workspace you belong to. A customer membership/workspace-list endpoint is required before submitting."
    />
  );
}
