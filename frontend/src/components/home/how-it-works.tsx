import { Section, SectionHeading } from "./section";

const steps = [
  { title: "Customer asks", text: "Maya reports a missing parcel and gets reference RD-1042." },
  { title: "Routed to a team", text: "The category sends it to Delivery. A manager can assign or transfer it." },
  { title: "Agent replies", text: "The agent checks the AI priority suggestion and sends an answer." },
  { title: "Manager watches the clock", text: "An alert goes out if a deadline is close or missed." },
  { title: "Resolved and rated", text: "The agent explains the outcome. Maya rates it or asks for more help." },
];

/** Section 5: how a ticket moves, as a numbered timeline on a dark band. */
export function HowItWorks() {
  return (
    <Section id="how" className="!px-0 !py-0">
      <div className="mx-6 my-16 rounded-3xl bg-navy p-8 sm:p-12 lg:mx-12 lg:my-20 xl:mx-auto">
        <SectionHeading dark eyebrow="How it works" title="How a ticket moves" text="Five steps from the first message to a rating." />
        <ol className="relative grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div aria-hidden="true" className="absolute left-0 right-0 top-[18px] hidden h-px bg-gradient-to-r from-teal-300/60 via-violet-300/60 to-teal-300/60 lg:block" />
          {steps.map((s, i) => (
            <li key={s.title} className="relative flex flex-col gap-2">
              <span className="relative z-10 flex size-9 items-center justify-center rounded-full bg-teal-300 font-bold text-navy ring-4 ring-navy">{i + 1}</span>
              <strong className="text-[17px] text-white">{s.title}</strong>
              <span className="text-[14.5px] leading-relaxed text-slate-300">{s.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}