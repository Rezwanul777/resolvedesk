import { Section, SectionHeading } from "./section";


const clocks = [
  { label: "Urgent", reply: "30 min", solve: "4 h", fill: "w-[92%]", bar: "from-red-500 to-red-700", state: "Due soon" },
  { label: "High", reply: "2 h", solve: "8 h", fill: "w-[64%]", bar: "from-amber-500 to-amber-600", state: "On track" },
  { label: "Medium", reply: "4 h", solve: "2 days", fill: "w-[38%]", bar: "from-teal-500 to-teal-700", state: "On track" },
  { label: "Low", reply: "1 day", solve: "5 days", fill: "w-[15%]", bar: "from-slate-400 to-slate-600", state: "On track" },
];

/** Section 7: the two deadlines per ticket, shown as progress bars for each priority. */
export function Deadlines() {
  return (
    <Section id="deadlines" className="bg-secondary/60">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div>
          <SectionHeading eyebrow="Deadlines" title="Two clocks on every ticket" text="A first-reply time and a solution time, set by priority. Managers choose the times, the warning before each one and who is told." />
          <ul className="flex flex-col gap-3 text-[15.5px] text-slate-700">
            <li><strong>Warn early.</strong> Managers and the owner hear before a deadline passes.</li>
            <li><strong>Fair clocks.</strong> Pause while waiting for the customer, count only working hours.</li>
            <li><strong>Nobody unseen.</strong> Tickets with no owner still alert the managers.</li>
          </ul>
        </div>
        <div className="flex flex-col gap-4 rounded-3xl border bg-white p-6 shadow-lg" role="table" aria-label="Example deadlines by priority">
          {clocks.map((c) => (
            <div key={c.label} role="row" className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-sm">
                <span role="cell" className="font-semibold">{c.label}</span>
                <span role="cell" className="text-muted-foreground">Reply {c.reply} · Solve {c.solve}</span>
                <span role="cell" className="font-semibold">{c.state}</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100" aria-hidden="true">
                <div className={`h-2.5 rounded-full bg-gradient-to-r ${c.fill} ${c.bar}`} />
              </div>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">Example values. Every business sets its own.</p>
        </div>
      </div>
    </Section>
  );
}