import CustomerUnavailable from "@/components/customers/shared/CustomerUnavailable";

export default function CustomerNotifications() {
  return (
    <CustomerUnavailable
      title="Notifications unavailable"
      description="The backend does not currently expose customer notification list or read-state endpoints."
    />
  );
}
