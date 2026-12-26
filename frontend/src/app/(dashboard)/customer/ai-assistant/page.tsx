"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen, Bot, Search, Sparkles } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import CustomerFeatureShell from "@/components/customers/features/CustomerFeatureShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { searchSupportArticles } from "@/lib/customer-features-api";
import type { Workspace } from "@/types/workspace";

const suggestions = [
  "How do I reset my password?",
  "How can I track a support ticket?",
  "How do refunds work?",
  "How do I contact support?",
];

function Assistant({ workspace }: { workspace: Workspace }) {
  const [question, setQuestion] = useState("");
  const [submitted, setSubmitted] = useState("");
  const results = useQuery({
    queryKey: ["support-assistant", workspace.id, submitted],
    queryFn: () => searchSupportArticles(workspace, submitted),
    enabled: !!submitted,
    staleTime: 60_000,
  });

  function ask(value: string) {
    const trimmed = value.trim();
    if (!trimmed) return;
    setQuestion(trimmed);
    setSubmitted(trimmed);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <Card className="overflow-hidden border-slate-200">
        <div className="flex items-center gap-3 border-b border-slate-200 p-4">
          <div className="rounded-xl bg-blue-950 p-3 text-white"><Bot size={23} aria-hidden="true" /></div>
          <div>
            <h2 className="font-bold text-slate-950">ResolveDesk Support Assistant</h2>
            <p className="text-xs text-slate-500">Searches this business&apos;s published help articles</p>
          </div>
        </div>
        <CardContent className="space-y-5 bg-slate-50 p-5">
          <p className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-950">
            Answers come from published support articles. If no article matches, contact the support team rather than relying on an unverified answer.
          </p>

          <form
            className="flex gap-2 rounded-xl border border-slate-200 bg-white p-2"
            onSubmit={(event) => {
              event.preventDefault();
              ask(question);
            }}
          >
            <Input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask about an issue..."
              aria-label="Ask the support assistant"
              className="border-0 shadow-none focus-visible:ring-0"
            />
            <Button type="submit" disabled={!question.trim() || results.isFetching} size="icon" className="shrink-0 bg-blue-950 hover:bg-blue-900" aria-label="Search help articles">
              <Search size={17} aria-hidden="true" />
            </Button>
          </form>

          {results.isFetching && (
            <div className="h-24 animate-pulse rounded-xl bg-white" aria-label="Searching support articles" />
          )}
          {results.isError && (
            <p role="alert" className="text-sm text-destructive">
              Could not search support articles. {results.error.message}{" "}
              <button type="button" className="font-semibold underline" onClick={() => results.refetch()}>Retry</button>
            </p>
          )}
          {results.isSuccess && results.data.length === 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="font-semibold text-slate-950">No published article matched</h3>
              <p className="mt-1 text-sm text-slate-600">Send your question to the support team and continue in the saved ticket conversation.</p>
              <Button asChild className="mt-4 bg-blue-950 hover:bg-blue-900">
                <Link href="/customer/create-ticket">Create a support ticket</Link>
              </Button>
            </div>
          )}
          {results.data && results.data.length > 0 && (
            <section aria-live="polite" className="space-y-3">
              <h3 className="font-semibold text-slate-950">Published guidance for “{submitted}”</h3>
              {results.data.map((article) => (
                <article key={article.id} className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <BookOpen size={14} aria-hidden="true" />
                    {article.categoryName ?? "Help article"}
                  </div>
                  <h4 className="mt-2 font-semibold text-slate-950">{article.title}</h4>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{article.body}</p>
                </article>
              ))}
            </section>
          )}
        </CardContent>
      </Card>

      <aside className="space-y-5">
        <Card className="border-slate-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 font-semibold text-slate-950">
              <Sparkles size={18} className="text-blue-900" aria-hidden="true" />
              Suggested questions
            </div>
            <div className="mt-4 space-y-2">
              {suggestions.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => ask(item)}
                  className="w-full rounded-lg border border-slate-200 p-3 text-left text-sm text-slate-600 hover:border-blue-900 hover:bg-blue-50"
                >
                  {item}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
        <Button asChild variant="outline" className="w-full">
          <Link href="/customer/knowledge-base">Browse all help articles</Link>
        </Button>
      </aside>
    </div>
  );
}

export default function AIAssistantPage() {
  return (
    <CustomerFeatureShell
      title="AI Support Assistant"
      description="Get verified guidance from your business's published support articles."
    >
      {(workspace) => <Assistant workspace={workspace} />}
    </CustomerFeatureShell>
  );
}
