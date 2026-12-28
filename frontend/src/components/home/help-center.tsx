import { BookOpen, Search } from "lucide-react";

import { Section, SectionHeading } from "@/components/home/section";

const articles = ["How do I track my order?", "Returns window and refunds", "Changing my delivery address", "Why was I charged twice?"];

/** Section 9: self-service. Answers before a ticket is even needed. */
export function HelpCenter() {
  return (
    <Section id="help" className="bg-secondary/60">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div>
          <SectionHeading eyebrow="Help centre" title="Let customers find the answer first" text="Publish articles your customers can search. While someone writes a request, matching articles appear, and many never need to send it." />
          <ul className="flex flex-col gap-3 text-[15.5px] text-slate-700">
            <li>Agents write drafts when they see a question twice.</li>
            <li>A manager reviews, publishes and can withdraw an article at any time.</li>
            <li>Withdrawn articles disappear from search and suggestions at once.</li>
          </ul>
        </div>
        <div className="rounded-3xl border bg-white p-6 shadow-lg" role="img" aria-label="Example help centre search with four articles">
          <div aria-hidden="true" className="flex flex-col gap-4">
            <div className="flex items-center gap-2 rounded-xl border bg-secondary px-4 py-3 text-sm text-muted-foreground"><Search className="size-4" /> Search the help centre</div>
            {articles.map((a) => (
              <div key={a} className="flex items-center gap-3 rounded-xl border p-3.5 text-[15px] font-medium transition hover:bg-secondary">
                <BookOpen className="size-4 text-teal-700" /> {a}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}