"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ThumbsDown, ThumbsUp } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useArticleFeedback, usePublicArticle } from "@/hooks/use-articles";

/** /b/<slug>/help/<id>  (public) */
export function ArticleView({ slug, id }: { slug: string; id: string }) {
  const article = usePublicArticle(slug, id);
  const feedback = useArticleFeedback(slug, id);
  const [answer, setAnswer] = useState<boolean | null>(null);

  const back = (
    <Link href={`/b/${slug}/help`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
      <ArrowLeft className="size-4" aria-hidden="true" /> All help articles
    </Link>
  );

  if (article.isPending) return <div className="h-64 animate-pulse rounded-xl bg-background" aria-label="Loading" />;
  if (article.isError) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <Card>
          <CardContent className="flex flex-col items-start gap-3 p-6" role="alert">
            <h1 className="text-2xl font-bold">We could not find this article</h1>
            <p className="text-[15px] text-muted-foreground">It may have been removed.</p>
            <Button asChild><Link href={`/b/${slug}/new`}>Get help</Link></Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const a = article.data;
  function vote(helpful: boolean) {
    setAnswer(helpful);
    feedback.mutate(helpful);
  }

  return (
    <div className="flex flex-col gap-6">
      {back}
      <div>
        {a.categoryName && <p className="text-sm font-semibold text-muted-foreground">{a.categoryName}</p>}
        <h1 className="text-[28px] font-bold leading-tight">{a.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Updated {new Date(a.updatedAt).toLocaleDateString()}</p>
      </div>
      <Card>
        <CardContent className="flex flex-col gap-4 p-6 text-[16px] leading-relaxed">
          {a.body.split(/\n\s*\n/).map((p, i) => (
            <p key={i} className="whitespace-pre-wrap">{p}</p>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex flex-col items-start gap-3 p-5" role="group" aria-label="Was this article helpful?">
          {answer === null ? (
            <>
              <p className="font-semibold">Did this answer your question?</p>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => vote(true)}><ThumbsUp className="size-4" aria-hidden="true" /> Yes</Button>
                <Button variant="outline" onClick={() => vote(false)}><ThumbsDown className="size-4" aria-hidden="true" /> No</Button>
              </div>
            </>
          ) : answer ? (
            <p role="status" className="font-semibold">Thanks. Glad it helped.</p>
          ) : (
            <div role="status" className="flex flex-col items-start gap-3">
              <p className="font-semibold">Sorry about that. Our team can help.</p>
              <Button asChild><Link href={`/b/${slug}/new`}>Get help</Link></Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}