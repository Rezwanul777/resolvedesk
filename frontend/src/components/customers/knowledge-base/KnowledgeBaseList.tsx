import CustomerUnavailable from "@/components/customers/shared/CustomerUnavailable";

export default function KnowledgeBaseList() {
  return (
    <CustomerUnavailable
      title="Help Center unavailable"
      description="The article API requires a workspace ID, but the backend does not expose a customer membership/workspace-list endpoint."
    />
  );
}
