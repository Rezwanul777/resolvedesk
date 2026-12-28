import Link from "next/link";
import { Check } from "lucide-react";

import { Section, SectionHeading } from "./section";
import { Button } from "@/components/ui/button";

const included = ["Unlimited tickets, agents and customers", "Teams, categories and routing", "Deadlines, warnings and alerts", "Help centre and ratings", "AI priority suggestions", "Your own customer link: /b/your-name"];

/** Section 12: one simple price idea. A single setup fee, paid once with bKash. No plans. */
export function Pricing() {
  return (
    <Section id="pricing">
      <SectionHeading eyebrow="Pricing" title="Pay once. No plans. No limits." text="Setting up a business costs a one-time fee, paid with bKash. After that, everything is included." center />
      <div className="relative mx-auto max-w-xl rounded-3xl border-2 border-teal-600 bg-white p-8 shadow-xl">
        <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-teal-600 px-4 py-1 text-[13px] font-semibold text-white">One-time setup fee</span>
        <p className="mb-1 text-center font-heading text-3xl font-bold">Everything included</p>
        <p className="mb-6 text-center text-sm text-muted-foreground">Paid once when you create your business, with bKash.</p>
        <ul className="mb-8 flex flex-col gap-3">
          {included.map((t) => (
            <li key={t} className="flex gap-3 text-[15.5px]"><Check className="mt-0.5 size-5 shrink-0 text-teal-700" aria-hidden="true" /> {t}</li>
          ))}
        </ul>
        <Button size="lg" asChild className="w-full"><Link href="/sign-up">Create your business</Link></Button>
      </div>
    </Section>
  );
}