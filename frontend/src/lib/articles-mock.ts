/**
 * MOCK HELP ARTICLES (frontend only), stored in localStorage.
 * Public routes work without signing in and show PUBLISHED articles only.
 * Manager routes show drafts too and need the Manager role.
 */
import { ApiError } from "@/lib/api-client";
import { categoriesFor, requireUser } from "@/lib/tickets-mock";
import { getPublicWorkspace, isManagerOf, isStaffOf } from "@/lib/workspaces-mock";
import type {
  ArticleDetail,
  ArticleStatus,
  ArticleSummary,
  ManagerArticle,
  SaveArticleInput,
} from "@/types/article";

type Stored = {
  id: string;
  workspaceId: string;
  title: string;
  body: string;
  categoryId: string | null;
  status: ArticleStatus;
  views: number;
  helpfulYes: number;
  helpfulNo: number;
  updatedAt: string;
};

const KEY = "resolvedesk.articles";
const wait = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));
const NORTHWIND = "ws-northwind";

const SEED: Stored[] = [
  {
    id: "art-order", workspaceId: NORTHWIND, title: "Where is my order?", categoryId: "cat-delivery", status: "PUBLISHED",
    views: 214, helpfulYes: 38, helpfulNo: 6, updatedAt: "2026-12-10T09:00:00.000Z",
    body: "Open your order confirmation email and select Track order. Tracking updates can take up to 24 hours after dispatch.\n\nIf tracking says delivered but you have not received the parcel, check with neighbours and look around your property. Then send us a request and include the order number.\n\nStandard delivery takes 3 to 5 working days.",
  },
  {
    id: "art-refunds", workspaceId: NORTHWIND, title: "How refunds work", categoryId: "cat-payment", status: "PUBLISHED",
    views: 168, helpfulYes: 29, helpfulNo: 9, updatedAt: "2026-12-08T09:00:00.000Z",
    body: "Once we receive your return, we send the refund to the original payment method within 5 working days.\n\nYour bank may need a few more days to show it on your statement. If 10 days have passed, send us a request with your return tracking number.",
  },
  {
    id: "art-email", workspaceId: NORTHWIND, title: "Change your email address", categoryId: "cat-account", status: "PUBLISHED",
    views: 97, helpfulYes: 21, helpfulNo: 2, updatedAt: "2026-12-05T09:00:00.000Z",
    body: "Sign in, open Account, then select Email. Enter the new address and confirm it with the code we send you.\n\nUntil you confirm, we keep using your old address.",
  },
  {
    id: "art-holiday", workspaceId: NORTHWIND, title: "Holiday delivery times", categoryId: "cat-delivery", status: "DRAFT",
    views: 0, helpfulYes: 0, helpfulNo: 0, updatedAt: "2026-12-20T09:00:00.000Z",
    body: "Orders placed after 18 December may arrive in January. We will confirm the final dates here.",
  },
];

function readAll(): Stored[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const all = JSON.parse(raw) as Stored[];
      for (const a of SEED) if (!all.some((x) => x.id === a.id)) all.push(structuredClone(a));
      return all;
    }
  } catch {
    /* fall through */
  }
  return structuredClone(SEED);
}
const writeAll = (all: Stored[]) => window.localStorage.setItem(KEY, JSON.stringify(all));

const categoryName = (a: Stored) =>
  a.categoryId ? (categoriesFor(a.workspaceId).find((c) => c.id === a.categoryId)?.name ?? null) : null;

function excerpt(body: string): string {
  const first = body.split(/\n\s*\n/)[0] ?? "";
  return first.length > 140 ? `${first.slice(0, 137)}...` : first;
}

const toSummary = (a: Stored): ArticleSummary => ({
  id: a.id, title: a.title, excerpt: excerpt(a.body), categoryName: categoryName(a), updatedAt: a.updatedAt,
});

const toManager = (a: Stored): ManagerArticle => ({
  id: a.id, title: a.title, body: a.body, categoryId: a.categoryId, categoryName: categoryName(a),
  status: a.status, views: a.views, updatedAt: a.updatedAt,
  helpfulPercent: a.helpfulYes + a.helpfulNo ? Math.round((a.helpfulYes / (a.helpfulYes + a.helpfulNo)) * 100) : null,
});

/** Words of 3+ letters, lower case, for the simple search the demo uses. */
const words = (text: string): string[] => text.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];

// ---- Public (no sign-in) ---------------------------------------------------------------

/** GET /public/workspaces/:slug/articles?q=&limit= */
export async function listPublicArticles(slug: string, query: { q?: string; limit?: number }): Promise<ArticleSummary[]> {
  await wait();
  const workspace = await getPublicWorkspace(slug);
  const terms = words(query.q ?? "");
  const scored = readAll()
    .filter((a) => a.workspaceId === workspace.id && a.status === "PUBLISHED")
    .map((a) => {
      const title = words(a.title);
      const body = words(a.body);
      const score = terms.reduce((sum, t) => sum + (title.includes(t) ? 3 : 0) + (body.includes(t) ? 1 : 0), 0);
      return { a, score };
    })
    .filter((x) => !terms.length || x.score > 0)
    .sort((x, y) => y.score - x.score || x.a.title.localeCompare(y.a.title));
  return scored.slice(0, query.limit ?? 50).map((x) => toSummary(x.a));
}

/** GET /public/workspaces/:slug/articles/:id  (counts one view) */
export async function getPublicArticle(slug: string, id: string): Promise<ArticleDetail> {
  await wait();
  const workspace = await getPublicWorkspace(slug);
  const all = readAll();
  const found = all.find((a) => a.id === id && a.workspaceId === workspace.id && a.status === "PUBLISHED");
  if (!found) throw new ApiError("Article not found.", { status: 404, code: "ARTICLE_NOT_FOUND" });
  found.views += 1;
  writeAll(all);
  return { ...toSummary(found), body: found.body };
}

/** POST /public/workspaces/:slug/articles/:id/feedback { helpful } */
export async function sendArticleFeedback(slug: string, id: string, helpful: boolean): Promise<void> {
  await wait(250);
  const workspace = await getPublicWorkspace(slug);
  const all = readAll();
  const found = all.find((a) => a.id === id && a.workspaceId === workspace.id && a.status === "PUBLISHED");
  if (!found) throw new ApiError("Article not found.", { status: 404, code: "ARTICLE_NOT_FOUND" });
  if (helpful) found.helpfulYes += 1;
  else found.helpfulNo += 1;
  writeAll(all);
}

// ---- Manager ---------------------------------------------------------------------------

async function requireManager(workspaceId: string) {
  const user = await requireUser();
  if (!isManagerOf(workspaceId, user.id)) {
    throw new ApiError("Forbidden. You don't have permission to access this resource.", { status: 403, code: "FORBIDDEN" });
  }
}

/** Agents may read the list and write drafts. Only a Manager publishes, edits, withdraws or deletes. */
async function requireStaff(workspaceId: string) {
  const user = await requireUser();
  if (!isStaffOf(workspaceId, user.id)) {
    throw new ApiError("Forbidden. You don't have permission to access this resource.", { status: 403, code: "FORBIDDEN" });
  }
  return { isManager: isManagerOf(workspaceId, user.id) };
}

/** GET /workspaces/:wid/articles */
export async function listManagerArticles(workspaceId: string): Promise<ManagerArticle[]> {
  await wait();
  await requireStaff(workspaceId);
  return readAll()
    .filter((a) => a.workspaceId === workspaceId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map(toManager);
}

/** POST /workspaces/:wid/articles, PATCH /workspaces/:wid/articles/:id */
export async function saveArticle(workspaceId: string, input: SaveArticleInput): Promise<ManagerArticle> {
  await wait(500);
  const { isManager } = await requireStaff(workspaceId);
  const title = input.title.trim();
  const body = input.body.trim();
  if (title.length < 3) throw new ApiError("Add a title of at least 3 characters.", { status: 400, code: "VALIDATION_ERROR", fields: { title: "Add a title of at least 3 characters." } });
  if (body.length < 10) throw new ApiError("Write at least a sentence.", { status: 400, code: "VALIDATION_ERROR", fields: { body: "Write at least a sentence." } });
  const all = readAll();
  const now = new Date().toISOString();
  if (!isManager) {
    const existing = input.id ? all.find((a) => a.id === input.id && a.workspaceId === workspaceId) : undefined;
    if (input.status !== "DRAFT" || (existing && existing.status !== "DRAFT")) {
      throw new ApiError("Only a manager can publish, change or withdraw a published article. You can save drafts.", { status: 403, code: "MANAGER_ONLY" });
    }
  }
  let article = input.id ? all.find((a) => a.id === input.id && a.workspaceId === workspaceId) : undefined;
  if (input.id && !article) throw new ApiError("Article not found.", { status: 404, code: "ARTICLE_NOT_FOUND" });
  if (article) {
    Object.assign(article, { title, body, categoryId: input.categoryId, status: input.status, updatedAt: now });
  } else {
    article = { id: crypto.randomUUID(), workspaceId, title, body, categoryId: input.categoryId, status: input.status, views: 0, helpfulYes: 0, helpfulNo: 0, updatedAt: now };
    all.push(article);
  }
  writeAll(all);
  return toManager(article);
}

/** DELETE /workspaces/:wid/articles/:id */
export async function deleteArticle(workspaceId: string, id: string): Promise<void> {
  await wait(400);
  await requireManager(workspaceId);
  writeAll(readAll().filter((a) => !(a.id === id && a.workspaceId === workspaceId)));
}
