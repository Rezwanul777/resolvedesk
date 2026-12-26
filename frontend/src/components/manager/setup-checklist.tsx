"use client";

import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { useManagerArticles } from "@/hooks/use-articles";
import { useDeadlines, useManagerCategories, useTeams } from "@/hooks/use-manager";
import { DEFAULT_DEADLINES } from "@/types/manager";

/** Steps that get a new business ready for customers. Disappears when all are done. */
export function SetupChecklist({ slug, workspaceId }: { slug: string; workspaceId: string }) {
  const teams = useTeams(workspaceId);
  const categories = useManagerCategories(workspaceId);
  const deadlines = useDeadlines(workspaceId);
  const articles = useManagerArticles(workspaceId);
  if (!teams.data || !categories.data || !deadlines.data || !articles.data) return null;

  const steps = [
    { done: teams.data.length > 0, label: "Create a team", href: "teams", why: "Tickets go to a team." },
    { done: categories.data.some((c) => c.active), label: "Create a category", href: "categories", why: "Customers pick one when they send a request." },
    { done: teams.data.some((t) => t.members.length > 0), label: "Add an agent to a team", href: "members", why: "Someone has to answer." },
    { done: JSON.stringify(deadlines.data) !== JSON.stringify(DEFAULT_DEADLINES), label: "Check your deadlines", href: "deadlines", why: "Set how fast you reply and solve." },
    { done: articles.data.some((a) => a.status === "PUBLISHED"), label: "Publish a help article", href: "articles", why: "Customers may find the answer first." },
  ];
  if (steps.every((s) => s.done)) return null;
  const doneCount = steps.filter((s) => s.done).length;

  return (
    <Card className="mb-6">
      <CardContent className="p-5">
        <h2 className="text-lg font-bold">Get ready for customers ({doneCount} of {steps.length} done)</h2>
        <ul className="mt-3 flex flex-col gap-2.5">
          {steps.map((s) => (
            <li key={s.label} className="flex items-start gap-2.5 text-[15px]">
              {s.done ? (
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-700" aria-label="Done" />
              ) : (
                <Circle className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-label="Not done yet" />
              )}
              <span>
                {s.done ? (
                  <span className="text-muted-foreground line-through">{s.label}</span>
                ) : (
                  <Link className="font-semibold text-primary hover:underline" href={`/b/${slug}/manager/${s.href}`}>{s.label}</Link>
                )}
                {!s.done && <span className="block text-sm text-muted-foreground">{s.why}</span>}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}