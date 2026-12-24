"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePublicArticles } from "@/hooks/use-articles";
import { usePublicWorkspace } from "@/hooks/use-workspaces";
import type { ArticleSummary } from "@/types/article";

/** /b/<slug>/help  (public: no sign-in needed) */
export function HelpCenter({ slug }: { slug: string }) {
  const business = usePublicWorkspace(slug);
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setQ(input.trim()), 300);
    return () => clearTimeout(id);
  }, [input]);
  const articles = usePublicArticles(slug, q, !business.isError);

  if (business.isError) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 p-6" role="alert">
          <h1 className="text-2xl font-bold">We could not find this business</h1>
          <Button asChild variant="outline"><Link href="/">Go to home</Link></Button>
        </CardContent>
      </Card>
    );
  }

  // Group by category when not searching.
  const items: ArticleSummary[] = articles.data ?? [];
  const groups = q
    ? [{ name: "Results", items }]
    : Object.entries(
        items.reduce<Record<string, ArticleSummary[]>>((acc, a) => {
          (acc[a.categoryName ?? "General"] ??= []).push(a);
          return acc;
        }, {}),
      ).map(([name, list]) => ({ name, items: list }));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href={`/b/${slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true" /> {business.data?.name ?? "Back"}
        </Link>
        <h1 className="mt-3 text-[28px] font-bold leading-tight">Help articles</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">Find an answer quickly. If you cannot, send us a request.</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="help-search">Search</Label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input id="help-search" className="pl-9" value={input} onChange={(e) => setInput(e.target.value)} placeholder="For example: refund" />
        </div>
      </div>

      {articles.isPending ? (
        <div className="h-40 animate-pulse rounded-xl bg-background" aria-label="Loading" />
      ) : articles.isError ? (
        <p role="alert" className="text-destructive">{articles.error.message}</p>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3 p-6" role="status">
            <h2 className="text-lg font-semibold">{q ? "No articles match your search" : "No articles yet"}</h2>
            <p className="text-[15px] text-muted-foreground">Send us a request and the support team will help you.</p>
            <Button asChild><Link href={`/b/${slug}/new`}>Get help</Link></Button>
          </CardContent>
        </Card>
      ) : (
        groups.map((g) => (
          <section key={g.name} aria-label={g.name} className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{g.name}</h2>
            <Card>
              <CardContent className="p-0">
                <ul className="divide-y">
                  {g.items.map((a) => (
                    <li key={a.id}>
                      <Link href={`/b/${slug}/help/${a.id}`} className="block px-5 py-4 hover:bg-secondary">
                        <span className="text-[17px] font-semibold text-primary">{a.title}</span>
                        <span className="mt-0.5 block text-[15px] text-muted-foreground">{a.excerpt}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </section>
        ))
      )}
    </div>
  );
}