import { Sparkles } from "lucide-react";

import { Section, SectionHeading } from "@/components/home/section";

/** Section 8: the one AI feature, priority prediction. Always shown as a suggestion. */
export function AiPriority() {
  return (
    <Section id="ai">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div className="order-2 rounded-3xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white p-7 shadow-lg lg:order-1" role="img" aria-label="Example AI priority suggestion: High, the customer says they were charged twice">
          <div aria-hidden="true" className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-violet-800"><Sparkles className="size-4" /> AI priority suggestion</span>
              <span className="text-xs font-semibold text-muted-foreground">Ready</span>
            </div>
            <p className="text-xs font-semibold text-amber-900">AI suggestion. Check it before you use it.</p>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-bold text-orange-800">High</span>
              <span className="text-sm text-muted-foreground">now: medium</span>
            </div>
            <p className="text-[15px]">The customer says they were charged twice.</p>
            <p className="text-sm text-muted-foreground">Deadlines now: first reply 4 h. With this priority: 2 h.</p>
            <div className="flex gap-2">
              <span className="rounded-md bg-primary px-3.5 py-2 text-sm font-semibold text-white">Ask a Manager to change it</span>
              <span className="rounded-md px-3.5 py-2 text-sm font-semibold">Dismiss</span>
            </div>
          </div>
        </div>
        <div className="order-1 lg:order-2">
          <SectionHeading eyebrow="AI assistance" title="AI suggests. People decide." text="One focused AI feature: it reads a ticket and suggests how urgent it is, so the right tickets get seen first." />
          <ul className="flex flex-col gap-3 text-[15.5px] text-slate-700">
            <li>Shown to staff only. Customers never see it.</li>
            <li>Never changes a ticket by itself. An agent asks, a manager confirms.</li>
            <li>The reason is written in plain words, and it says when it is out of date.</li>
            <li>A manager can switch it off for the whole business. Setting the priority by hand always works.</li>
          </ul>
        </div>
      </div>
    </Section>
  );
}