import { Section, SectionHeading } from "./section";


const bars = [38, 52, 44, 70, 58, 82, 64];
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Section 10: what a manager sees. Numbers are examples. */
export function DashboardPreview() {
  return (
    <Section id="dashboard">
      <SectionHeading eyebrow="For managers" title="Know where things stand" text="A dashboard with the numbers a manager actually acts on. Filter by team or by agent." center />
      <div className="mx-auto max-w-4xl rounded-3xl border bg-white p-6 shadow-xl" role="img" aria-label="Example manager dashboard with tickets by day, deadline status and customer rating">
        <div aria-hidden="true" className="grid gap-5 md:grid-cols-3">
          {[
            { k: "New tickets", v: "128", s: "last 7 days" },
            { k: "Backlog", v: "14", s: "open, older than 7 days" },
            { k: "Customer rating", v: "4.6 / 5", s: "from 63 ratings" },
          ].map((c) => (
            <div key={c.k} className="rounded-2xl bg-secondary p-4">
              <div className="text-sm text-muted-foreground">{c.k}</div>
              <div className="font-heading text-3xl font-bold">{c.v}</div>
              <div className="text-xs text-muted-foreground">{c.s}</div>
            </div>
          ))}
          <div className="rounded-2xl border p-4 md:col-span-2">
            <div className="mb-3 text-sm font-semibold">Tickets by day</div>
            <div className="flex h-32 items-end gap-3">
              {bars.map((b, i) => (
                <div key={days[i]} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="w-full rounded-t-md bg-gradient-to-t from-teal-600 to-teal-400" style={{ height: `${Math.round(b * 1.1)}px` }} />
                  <span className="text-[11px] text-muted-foreground">{days[i]}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border p-4">
            <div className="mb-3 text-sm font-semibold">Deadlines</div>
            <div className="flex flex-col gap-2 text-sm">
              <div className="flex justify-between"><span>On time</span><strong className="text-teal-700">91%</strong></div>
              <div className="flex justify-between"><span>Due soon</span><strong className="text-amber-700">6</strong></div>
              <div className="flex justify-between"><span>Missed</span><strong className="text-red-700">3</strong></div>
            </div>
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">Example numbers for illustration.</p>
      </div>
    </Section>
  );
}