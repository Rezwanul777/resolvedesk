import { request, requestPage } from "@/lib/api-client";
import { USE_MOCK_API } from "@/lib/auth-api";
import * as articlesMock from "@/lib/articles-mock";
import * as mock from "@/lib/tickets-mock";
import type { CustomerAttachment } from "@/types/attachment";
import type { ArticleSummary } from "@/types/article";

export function listCustomerAttachments(
  workspaceId: string,
  query: { page: number; limit: number; search?: string; type?: "image" | "pdf" },
) {
  if (USE_MOCK_API) return mock.listCustomerAttachments(workspaceId, query);
  return requestPage<CustomerAttachment>(
    `/attachments/workspace/${encodeURIComponent(workspaceId)}`,
    { query },
  );
}

export type SupportArticleSuggestion = ArticleSummary & { body: string };

export async function searchSupportArticles(
  workspace: { id: string; slug: string },
  query: string,
): Promise<SupportArticleSuggestion[]> {
  if (USE_MOCK_API) {
    const matches = await articlesMock.listPublicArticles(workspace.slug, { q: query, limit: 6 });
    return Promise.all(
      matches.map(async (article) => {
        const detail = await articlesMock.getPublicArticle(workspace.slug, article.id);
        return { ...article, body: detail.body };
      }),
    );
  }

  const result = await request<{
    items: {
      id: string;
      category: { name: string } | null;
      currentVersion: { title: string; body: string } | null;
      updatedAt: string;
    }[];
    nextCursor: string | null;
  }>("/articles", {
    query: { workspaceId: workspace.id, q: query, limit: 6 },
  });

  return result.items.flatMap((item) => {
    if (!item.currentVersion) return [];
    return [{
      id: item.id,
      title: item.currentVersion.title,
      body: item.currentVersion.body,
      excerpt: item.currentVersion.body.slice(0, 140),
      categoryName: item.category?.name ?? null,
      updatedAt: item.updatedAt,
    }];
  });
}
