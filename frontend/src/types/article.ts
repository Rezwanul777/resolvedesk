/** WITHDRAWN: taken down from the help centre, kept for the Manager. */
export type ArticleStatus = "DRAFT" | "PUBLISHED" | "WITHDRAWN";

export const ARTICLE_STATUS_LABEL: Record<ArticleStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  WITHDRAWN: "Withdrawn",
};

/** What a customer sees in lists and suggestions. */
export type ArticleSummary = {
  id: string;
  title: string;
  excerpt: string;
  categoryName: string | null;
  updatedAt: string;
};

export type ArticleDetail = ArticleSummary & { body: string };

/** What a Manager sees. */
export type ManagerArticle = {
  id: string;
  title: string;
  body: string;
  categoryId: string | null;
  categoryName: string | null;
  status: ArticleStatus;
  views: number;
  /** Percent of "yes" answers to "Did this answer your question?", or null when nobody answered. */
  helpfulPercent: number | null;
  updatedAt: string;
};

export type SaveArticleInput = {
  id?: string;
  title: string;
  body: string;
  categoryId: string | null;
  status: ArticleStatus;
};
