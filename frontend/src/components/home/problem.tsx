import { Check, X } from "lucide-react";

import { Section, SectionHeading } from "./section";

const before = [
  "Two agents each think the other has replied",
  "Customers write again to ask where things are",
  "Nobody notices a late ticket until the customer is angry",
  "Private notes leak into customer emails",
];
const after = [
  "One owner on every ticket, visible to everyone",
  "A reference number and live status for the customer",
  "Warnings before each deadline, alerts when one is missed",
  "Public replies and private notes are clearly separate",
];

/** Section 3: the problem and the fix side by side. */
export function Problem() {
  return (
    <Section id="why">
      <SectionHeading eyebrow="Why ResolveDesk" title="Support gets messy without a clear owner" text="Shared inboxes and chat threads work until the volume grows. Then things fall through the cracks." />
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-red-100 bg-red-50/60 p-7">
          <h3 className="mb-4 text-xl font-bold text-red-900">Without a helpdesk</h3>
          <ul className="flex flex-col gap-3">
            {before.map((t) => (
              <li key={t} className="flex gap-3 text-[15.5px] text-red-950">
                <X className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden="true" /> {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl border border-teal-200 bg-teal-50/70 p-7">
          <h3 className="mb-4 text-xl font-bold text-teal-900">With ResolveDesk</h3>
          <ul className="flex flex-col gap-3">
            {after.map((t) => (
              <li key={t} className="flex gap-3 text-[15.5px] text-teal-950">
                <Check className="mt-0.5 size-5 shrink-0 text-teal-700" aria-hidden="true" /> {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}