import CustomerUnavailable from "@/components/customers/shared/CustomerUnavailable";

export default function CustomerSettings() {
  return (
    <CustomerUnavailable
      title="Settings unavailable"
      description="The backend has no customer notification-preference or authenticated password-change endpoints. No local-only settings or password form is shown."
    />
  );
}
