import { Bell, FileText, Inbox, MessageSquareLock, Star, Users } from "lucide-react";

import { Section, SectionHeading } from "@/components/home/section";

const features = [
  { icon: Inbox, title: "Shared agent inbox", text: "Filter by status, category and owner. See the next deadline of every ticket in one column.", tone: "bg-teal-100 text-teal-800" },
  { icon: Users, title: "Teams and routing", text: "Each category goes to the right team. A manager can assign or transfer a ticket in a click.", tone: "bg-violet-100 text-violet-800" },
  { icon: MessageSquareLock, title: "Public replies, private notes", text: "Agents talk to each other safely. Customers only ever see what was meant for them.", tone: "bg-amber-100 text-amber-800" },
  { icon: Bell, title: "Notifications that matter", text: "Replies, assignments, status changes and deadline alerts, with a bell and a full page.", tone: "bg-sky-100 text-sky-800" },
  { icon: FileText, title: "Help centre", text: "Publish articles so customers find answers first. Suggestions appear while they write a request.", tone: "bg-emerald-100 text-emerald-800" },
  { icon: Star, title: "Ratings and follow-up", text: "Customers rate the solution or say it is not solved. The ticket reopens on its own.", tone: "bg-rose-100 text-rose-800" },
];

/** Section 4: six features as icon cards. */
export function Features() {
  return (
    <Section id="features" className="bg-secondary/60">
      <SectionHeading eyebrow="Features" title="Everything a support desk needs, nothing it doesn't" text="Built around one idea: a ticket always has an owner, a status and a clock." />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f) => (
          <article key={f.title} className="group rounded-2xl border bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">
            <span className={`mb-4 flex size-11 items-center justify-center rounded-xl ${f.tone}`}>
              <f.icon className="size-5" aria-hidden="true" />
            </span>
            <h3 className="mb-1.5 text-lg font-bold">{f.title}</h3>
            <p className="text-[15px] leading-relaxed text-slate-700">{f.text}</p>
          </article>
        ))}
      </div>
    </Section>
  );
}