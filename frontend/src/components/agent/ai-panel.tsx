"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, Sparkles } from "lucide-react";

import { PriorityBadge } from "@/components/agent/priority-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAiSuggestion } from "@/hooks/use-agent";
import { AiSuggestion } from "@/types/ai";


/**
 * Staff-only help. It never sends, assigns or changes anything: "Use as reply draft" only puts
 * the text in the reply box, where the person reads and edits it before pressing Send.
 */
export function AiPanel({
  slug,
  workspaceId,
  ticketId,
  onUseDraft,
}: {
  slug: string;
  workspaceId: string;
  ticketId: string;
  onUseDraft: (text: string) => void;
}) {
  const ask = useAiSuggestion();
  const [result, setResult] = useState<AiSuggestion | null>(null);
  const [used, setUsed] = useState(false);

  function run() {
    setUsed(false);
    ask.mutate({ workspaceId, ticketId }, { onSuccess: setResult });
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-5">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
          <Sparkles className="size-4" aria-hidden="true" /> AI suggestion
        </h2>

        {!result && (
          <p className="text-sm text-muted-foreground">
            Get a summary, a reply draft and a priority idea. You stay in charge: nothing is sent or changed for you.
          </p>
        )}

        {ask.isError && <p role="alert" className="text-sm text-destructive">{ask.error.message}</p>}

        {result && (
          <div className="flex flex-col gap-3" aria-live="polite">
            <p className="rounded-md bg-amber-50 px-2.5 py-1.5 text-sm text-amber-900">
              Made by AI. Check it before you use it.
            </p>
            <div>
              <h3 className="text-sm font-semibold">Summary</h3>
              <p className="text-[15px]">{result.summary}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Reply draft</h3>
              <p className="whitespace-pre-wrap rounded-md border bg-secondary/50 p-2.5 text-[15px]">{result.suggestedReply}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    onUseDraft(result.suggestedReply);
                    setUsed(true);
                  }}
                >
                  Use as reply draft
                </Button>
                {used && <span role="status" className="text-sm text-muted-foreground">Added to your reply box. Edit it, then send.</span>}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Priority idea</h3>
              <div className="flex items-center gap-2"><PriorityBadge priority={result.suggestedPriority} /></div>
              <p className="mt-1 text-sm text-muted-foreground">{result.priorityReason} Change the priority yourself if you agree.</p>
            </div>
            {result.relatedArticles.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold">Related help articles</h3>
                <ul className="list-disc pl-5 text-[15px]">
                  {result.relatedArticles.map((a) => (
                    <li key={a.id}>
                      <Link className="text-primary hover:underline" target="_blank" rel="noopener" href={`/b/${slug}/help/${a.id}`}>{a.title}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <Button variant="outline" size="sm" disabled={ask.isPending} onClick={run}>
          {ask.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {ask.isPending ? "Thinking…" : result ? "Suggest again" : "Suggest"}
        </Button>
      </CardContent>
    </Card>
  );
}