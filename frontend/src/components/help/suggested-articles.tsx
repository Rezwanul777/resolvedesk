"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Lightbulb } from "lucide-react";

import { usePublicArticles } from "@/hooks/use-articles";

/**
 * While the customer types a subject, show up to 3 matching help articles (opened in a new tab so
 * the form is not lost). Waits 400 ms after typing stops and starts from 4 characters.
 */
export function SuggestedArticles({ slug, subject }: { slug: string; subject: string }) {
  const [term, setTerm] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setTerm(subject.trim().length >= 4 ? subject.trim() : ""), 400);
    return () => clearTimeout(id);
  }, [subject]);

  const found = usePublicArticles(slug, term, term.length >= 4);
  const items = term ? (found.data ?? []) : [];
  if (!items.length) return null;

  return (
    <aside aria-label="Suggested help articles" className="rounded-md border border-teal-200 bg-accent p-3.5">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Lightbulb className="size-4" aria-hidden="true" /> These articles may answer your question
      </p>
      <ul className="mt-2 flex flex-col gap-1.5">
        {items.map((a) => (
          <li key={a.id}>
            <Link href={`/b/${slug}/help/${a.id}`} target="_blank" rel="noopener" className="text-[15px] font-medium text-primary hover:underline">
              {a.title}
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}