import KnowledgeArticleDetails from "@/components/customers/knowledge-base/KnowledgeArticleDetails";


type Props = {
  params: Promise<{ articleId: string }>;
};

export default async function KnowledgeArticlePage({ params }: Props) {
  const { articleId } = await params;

  return <KnowledgeArticleDetails articleId={articleId} />;
}
