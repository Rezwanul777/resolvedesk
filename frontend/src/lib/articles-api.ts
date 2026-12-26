import { request } from "@/lib/api-client";
import { USE_MOCK_API } from "@/lib/auth-api";
import * as mock from "@/lib/articles-mock";
import type { ArticleDetail, ArticleSummary, ManagerArticle, SaveArticleInput } from "@/types/article";

/**
 * Help article routes, relative to /api/v1. ALL ASSUMED (not in the backend yet):
 *   Public (no sign-in, published articles only):
 *     GET  /public/workspaces/:slug/articles?q=&limit=
 *     GET  /public/workspaces/:slug/articles/:id            (counts a view)
 *     POST /public/workspaces/:slug/articles/:id/feedback   { helpful: boolean }
 *   Manager:
 *     GET    /workspaces/:wid/articles
 *     POST   /workspaces/:wid/articles                      { title, body, categoryId, status }
 *     PATCH  /workspaces/:wid/articles/:id
 *     DELETE /workspaces/:wid/articles/:id
 * The body is plain text; blank lines split paragraphs. The screens never render it as HTML.
 */
const pub = (slug: string) => `/public/workspaces/${encodeURIComponent(slug)}/articles`;
const mgr = (wid: string) => `/workspaces/${encodeURIComponent(wid)}/articles`;

export function listPublicArticles(slug: string, query: { q?: string; limit?: number } = {}): Promise<ArticleSummary[]> {
  if (USE_MOCK_API) return mock.listPublicArticles(slug, query);
  return request<ArticleSummary[]>(pub(slug), { query });
}

export function getPublicArticle(slug: string, id: string): Promise<ArticleDetail> {
  if (USE_MOCK_API) return mock.getPublicArticle(slug, id);
  return request<ArticleDetail>(`${pub(slug)}/${encodeURIComponent(id)}`);
}

export function sendArticleFeedback(slug: string, id: string, helpful: boolean): Promise<void> {
  if (USE_MOCK_API) return mock.sendArticleFeedback(slug, id, helpful);
  return request(`${pub(slug)}/${encodeURIComponent(id)}/feedback`, { method: "POST", body: { helpful } });
}

export function listManagerArticles(workspaceId: string): Promise<ManagerArticle[]> {
  if (USE_MOCK_API) return mock.listManagerArticles(workspaceId);
  return request<ManagerArticle[]>(mgr(workspaceId));
}

export function saveArticle(workspaceId: string, input: SaveArticleInput): Promise<ManagerArticle> {
  if (USE_MOCK_API) return mock.saveArticle(workspaceId, input);
  const { id, ...body } = input;
  return id
    ? request<ManagerArticle>(`${mgr(workspaceId)}/${encodeURIComponent(id)}`, { method: "PATCH", body })
    : request<ManagerArticle>(mgr(workspaceId), { method: "POST", body });
}

export function deleteArticle(workspaceId: string, id: string): Promise<void> {
  if (USE_MOCK_API) return mock.deleteArticle(workspaceId, id);
  return request(`${mgr(workspaceId)}/${encodeURIComponent(id)}`, { method: "DELETE" });
}