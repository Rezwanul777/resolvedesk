import CustomerUnavailable from "@/components/customers/shared/CustomerUnavailable";

export default function KnowledgeArticleDetails({ articleId }: { articleId: string }) {
  return (
    <CustomerUnavailable
      title={`Help article ${articleId} unavailable`}
      description="The article API requires a workspace ID, but the backend does not expose a customer membership/workspace-list endpoint."
    />
  );
}
