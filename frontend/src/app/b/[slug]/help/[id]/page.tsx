import { Suspense } from "react";

import { ArticleView } from "@/components/help/article-view";
import { PageShell } from "@/components/ui/page-shell";


async function Content({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  return <ArticleView slug={slug} id={id} />;
}

export default function ArticlePage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  return (
    <PageShell>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-secondary" />}>
        <Content params={params} />
      </Suspense>
    </PageShell>
  );
}