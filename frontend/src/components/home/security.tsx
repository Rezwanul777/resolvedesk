import { EyeOff, KeyRound, LockKeyhole, ShieldCheck } from "lucide-react";

import { Section, SectionHeading } from "@/components/home/section";

const items = [
  { icon: EyeOff, title: "Platform staff never read tickets", text: "ResolveDesk's own admins see counts and statuses of businesses. Never a customer's message." },
  { icon: LockKeyhole, title: "Customers see only their own", text: "A ticket belongs to its requester. Internal notes are hidden from them everywhere." },
  { icon: KeyRound, title: "Passwords stay with you", text: "Nobody can set your password for you. Reset codes go to your email." },
  { icon: ShieldCheck, title: "Safe sessions", text: "Sign-in uses protected cookies and renews itself quietly, so your work is not lost." },
];

/** Section 11: privacy and safety, in four short promises. */
export function Security() {
  return (
    <Section id="security" className="!px-0 !py-0">
      <div className="mx-6 my-16 rounded-3xl bg-navy p-8 sm:p-12 lg:mx-12 lg:my-20 xl:mx-auto">
        <SectionHeading dark eyebrow="Privacy and safety" title="Built so private things stay private" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((i) => (
            <article key={i.title} className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <i.icon className="mb-3 size-6 text-teal-300" aria-hidden="true" />
              <h3 className="mb-1.5 text-[17px] font-bold text-white">{i.title}</h3>
              <p className="text-[14.5px] leading-relaxed text-slate-300">{i.text}</p>
            </article>
          ))}
        </div>
      </div>
    </Section>
  );
}