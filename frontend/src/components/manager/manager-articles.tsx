"use client";

import { useState } from "react";

import { ErrorBanner, FieldError, Skeleton, SuccessBanner } from "@/components/manager/bits";
import { ManagerPage } from "@/components/manager/manager-page";
import { SiteHeader } from "@/components/site-header";
import { StaffGate } from "@/components/agent/staff-gate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useDeleteArticle, useManagerArticles, useSaveArticle } from "@/hooks/use-articles";
import { useManagerCategories } from "@/hooks/use-manager";
import { ApiError } from "@/lib/api-client";
import { ARTICLE_STATUS_LABEL, type ArticleStatus, type ManagerArticle } from "@/types/article";

function Editor({ workspaceId, article, onDone, isManager }: { workspaceId: string; article: ManagerArticle | null; onDone: () => void; isManager: boolean }) {
  const save = useSaveArticle(workspaceId);
  const del = useDeleteArticle(workspaceId);
  const categories = useManagerCategories(isManager ? workspaceId : undefined);
  // An agent can write new drafts and change drafts. Everything else is read-only for them.
  const locked = !isManager && !!article && article.status !== "DRAFT";
  const [title, setTitle] = useState(article?.title ?? "");
  const [body, setBody] = useState(article?.body ?? "");
  const [categoryId, setCategoryId] = useState(article?.categoryId ?? "");
  const [confirm, setConfirm] = useState(false);
  const [saved, setSaved] = useState<ArticleStatus | null>(null);
  const fields = save.error instanceof ApiError ? save.error.fields : {};

  function submit(status: ArticleStatus) {
    setSaved(null);
    save.mutate(
      { id: article?.id, title, body, categoryId: categoryId || null, status },
      {
        onSuccess: () => {
          if (!article) onDone();
          else setSaved(status);
        },
      },
    );
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="art-title">Title</Label>
          <Input id="art-title" readOnly={locked} value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!fields.title} />
          <FieldError message={fields.title} />
        </div>
        {isManager && <div className="flex flex-col gap-1.5 sm:max-w-xs">
          <Label htmlFor="art-cat">Category (optional)</Label>
          <Select id="art-cat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">No category</option>
            {(categories.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </div>}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="art-body">Article</Label>
          <Textarea id="art-body" readOnly={locked} rows={10} value={body} onChange={(e) => setBody(e.target.value)} aria-invalid={!!fields.body} />
          <FieldError message={fields.body} />
          <p className="text-sm text-muted-foreground">Plain text. Leave a blank line between paragraphs.</p>
        </div>
        {save.isError && !Object.keys(fields).length && <ErrorBanner title="Could not save." message={save.error.message} />}
        {saved && (
          <SuccessBanner>
            {saved === "PUBLISHED" ? "Published. Customers can read it now." : saved === "WITHDRAWN" ? "Withdrawn. Customers cannot see it any more." : "Saved as a draft. Customers cannot see it."}
          </SuccessBanner>
        )}
        {locked && <p className="text-sm text-muted-foreground">This article is {ARTICLE_STATUS_LABEL[article.status].toLowerCase()}. Only a manager can change it.</p>}
        {!locked && (
          <div className="flex flex-wrap gap-3">
            {isManager && article?.status !== "PUBLISHED" && (
              <Button disabled={save.isPending} onClick={() => submit("PUBLISHED")}>{save.isPending ? "Saving…" : article?.status === "WITHDRAWN" ? "Publish again" : "Publish"}</Button>
            )}
            {isManager && article?.status === "PUBLISHED" && (
              <Button disabled={save.isPending} onClick={() => submit("PUBLISHED")}>{save.isPending ? "Saving…" : "Save changes"}</Button>
            )}
            {isManager && article?.status === "PUBLISHED" && (
              <Button variant="outline" disabled={save.isPending} onClick={() => submit("WITHDRAWN")}>Withdraw</Button>
            )}
            {(!article || article.status === "DRAFT") && (
              <Button variant={isManager ? "outline" : "default"} disabled={save.isPending} onClick={() => submit("DRAFT")}>
                {isManager ? "Save as draft" : save.isPending ? "Saving…" : "Save draft"}
              </Button>
            )}
            {isManager && article && (confirm ? (
              <Button variant="destructive" disabled={del.isPending} onClick={() => del.mutate(article.id, { onSuccess: onDone })}>Yes, delete</Button>
            ) : (
              <Button variant="outline" onClick={() => setConfirm(true)}>Delete</Button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Content({ workspaceId, isManager }: { workspaceId: string; isManager: boolean }) {
  const articles = useManagerArticles(workspaceId);
  const [selected, setSelected] = useState<string | null>(null);

  if (articles.isPending) return <Skeleton />;
  if (articles.isError) return <ErrorBanner title="Could not load articles." message={articles.error.message} />;
  const current = articles.data.find((a) => a.id === selected) ?? null;

  if (selected === "new" || current) {
    return (
      <div className="flex flex-col gap-4">
        <div><Button variant="ghost" onClick={() => setSelected(null)}>Back to all articles</Button></div>
        <Editor key={selected} isManager={isManager} workspaceId={workspaceId} article={selected === "new" ? null : current} onDone={() => setSelected(null)} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div><Button onClick={() => setSelected("new")}>New article</Button></div>
      <Card>
        <CardContent className="overflow-x-auto p-0">
          {articles.data.length === 0 ? (
            <p className="p-5 text-[15px] text-muted-foreground">No articles yet. Write one to help customers before they open a ticket.</p>
          ) : (
            <table className="w-full text-left text-[15px]">
              <caption className="sr-only">Help articles</caption>
              <thead className="border-b text-sm text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Title</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Category</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Views</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Helpful</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {articles.data.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3">
                      <button type="button" className="cursor-pointer text-left font-semibold text-primary hover:underline" onClick={() => setSelected(a.id)}>{a.title}</button>
                    </td>
                    <td className="px-4 py-3">{a.categoryName ?? "None"}</td>
                    <td className="px-4 py-3">
                      <Badge variant={a.status === "PUBLISHED" ? "success" : a.status === "WITHDRAWN" ? "warning" : "neutral"}>{ARTICLE_STATUS_LABEL[a.status]}</Badge>
                    </td>
                    <td className="px-4 py-3">{a.views}</td>
                    <td className="px-4 py-3">{a.helpfulPercent === null ? "No votes yet" : `${a.helpfulPercent}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/** /b/<slug>/manager/articles */
export function ManagerArticles({ slug }: { slug: string }) {
  return (
    <ManagerPage slug={slug} active="articles" title="Help articles" subtitle="Answers customers can read before they open a ticket. Drafts stay private.">
      {({ business }) => <Content workspaceId={business.id} isManager />}
    </ManagerPage>
  );
}

/** /b/<slug>/agent/articles: agents read the list and write drafts. A manager publishes them. */
export function AgentArticles({ slug }: { slug: string }) {
  return (
    <div className="min-h-screen bg-secondary">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-6 py-8">
        <StaffGate slug={slug}>
          {({ business }) => (
            <>
              <h1 className="text-[28px] font-bold leading-tight">Help articles</h1>
              <p className="mb-6 mt-1 text-[15px] text-muted-foreground">Write a draft when you see a question twice. A manager reviews and publishes it.</p>
              <Content workspaceId={business.id} isManager={false} />
            </>
          )}
        </StaffGate>
      </main>
    </div>
  );
}
