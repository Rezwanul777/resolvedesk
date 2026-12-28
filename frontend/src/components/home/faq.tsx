import { ChevronDown } from "lucide-react";

import { Section, SectionHeading } from "@/components/home/section";

const faqs = [
  { q: "Do customers need an account?", a: "Yes. A free account lets them follow their tickets, reply and rate the solution. They reach your business through your own link." },
  { q: "Who can see a ticket?", a: "The customer who sent it and the staff of that business. Internal notes are visible to staff only. ResolveDesk's own team cannot read ticket text." },
  { q: "Does the AI change my tickets?", a: "No. It only suggests a priority, to staff. An agent asks a manager, or a manager applies it. You can switch it off any time." },
  { q: "How does payment work?", a: "Creating a business costs a one-time setup fee, paid with bKash. Until it is paid the business is hidden from customers. There are no monthly plans." },
  { q: "Can I limit working hours for deadlines?", a: "Yes. Managers can count only working hours, pause the clock while waiting for the customer, and set a warning time for each priority." },
  { q: "Can I invite my team?", a: "Yes. Managers invite agents by email or by link, and choose which team each person works in." },
];

/** Section 13: questions people ask. Each one opens and closes with the keyboard too. */
export function Faq() {
  return (
    <Section id="faq" className="bg-secondary/60">
      <SectionHeading eyebrow="FAQ" title="Questions, answered" center />
      <div className="mx-auto flex max-w-3xl flex-col gap-3">
        {faqs.map((f) => (
          <details key={f.q} className="group rounded-2xl border bg-white p-5 shadow-sm open:shadow-md">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16.5px] font-semibold [&::-webkit-details-marker]:hidden">
              {f.q}
              <ChevronDown className="size-5 shrink-0 transition group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="mt-3 text-[15.5px] leading-relaxed text-slate-700">{f.a}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}