"use client";

import { WithGlobalManagerWorkspace } from "@/components/manager/global-manager-workspace";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useGlobalManagerArticles } from "@/hooks/use-manager-existing";

function KnowledgeBase({ workspaceId }: { workspaceId: string }) {
  const articles = useGlobalManagerArticles(workspaceId);
  const rows = articles.data?.pages.flatMap((page) => page.items) ?? [];

  if (articles.isPending) {
    return <div className="h-72 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading articles" />;
  }
  if (articles.isError) {
    return <p role="alert" className="text-sm text-destructive">Could not load articles. {articles.error.message}</p>;
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-slate-950">Knowledge Base</h1>
        <p className="mt-1 text-sm text-slate-600">Articles loaded from the selected workspace.</p>
      </header>
      <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        This page is read-only. The current backend has no category-list endpoint needed by the article editor.
      </p>
      <Card>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[560px] text-left text-sm">
            <caption className="sr-only">Workspace knowledge-base articles</caption>
            <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Title</th>
                <th scope="col" className="px-4 py-3">Category</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((article) => (
                <tr key={article.id}>
                  <td className="px-4 py-3 font-semibold">{article.currentVersion?.title ?? "Untitled article"}</td>
                  <td className="px-4 py-3">{article.category?.name ?? "Uncategorized"}</td>
                  <td className="px-4 py-3">
                    <Badge>{article.publicationState === "PUBLISHED" ? "Published" : "Draft"}</Badge>
                  </td>
                  <td className="px-4 py-3">{new Date(article.updatedAt).toLocaleDateString()}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={4} className="px-4 py-10 text-center text-slate-500">No articles found.</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
      {articles.hasNextPage && (
        <Button variant="outline" onClick={() => articles.fetchNextPage()} disabled={articles.isFetchingNextPage}>
          {articles.isFetchingNextPage ? "Loading…" : "Load more"}
        </Button>
      )}
    </div>
  );
}

export default function KnowledgeBasePage() {
  return (
    <WithGlobalManagerWorkspace>
      {(workspace) => <KnowledgeBase workspaceId={workspace.id} />}
    </WithGlobalManagerWorkspace>
  );
}
