import Link from "next/link";

import { Logo } from "@/components/logo";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Benefits from "@/components/landing/Benefits";
import Testimonials from "@/components/landing/Testimonials";
import FAQ from "@/components/landing/FAQ";

const features = [
  {
    who: "Customers",
    title: "Check progress yourself",
    text: "Every request gets a reference. Follow it under My Tickets, reply in the same conversation, and rate the solution.",
  },
  {
    who: "Agents",
    title: "See who has the case",
    text: "A shared inbox shows the owner, status, priority and the time left to reply. Public replies and private notes are clearly separate.",
  },
  {
    who: "Managers",
    title: "Step in before it is late",
    text: "Warnings come before each deadline. Reassign a case, review priority changes and read the dashboard.",
  },
];

const steps = [
  { title: "Customer asks", text: "Maya reports a missing parcel and gets reference RD-1042." },
  { title: "Routed to a team", text: "The category sends it to Delivery. A manager can assign or transfer it." },
  { title: "Agent replies", text: "The agent reviews AI suggestions and sends an approved reply." },
  { title: "Manager watches the clock", text: "An alert goes out if a deadline is close or missed." },
  { title: "Resolved and rated", text: "The agent explains the outcome. Maya rates it or asks for more help." },
];

const ai = [
  { title: "Classify", text: "Suggests a category and gives a short reason." },
  { title: "Predict priority", text: "Flags outages versus routine questions. A manager confirms." },
  { title: "Draft replies", text: "Writes an editable draft from your published articles." },
  { title: "Find duplicates", text: "Shows earlier reports of the same issue from the same customer." },
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-secondary px-6 py-16 lg:px-12 lg:py-20">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-12">
            <div className="flex min-w-75 flex-1 basis-120 flex-col gap-6">
              <span className="self-start rounded-full bg-teal-100 px-3 py-1.5 text-[13px] font-semibold text-accent-foreground">
                Customer support and helpdesk
              </span>
              <h1 className="text-4xl font-bold leading-[1.08] sm:text-5xl lg:text-[56px]">
                Every request gets an owner and a deadline.
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-slate-700">
                ResolveDesk gives each customer request a tracking number, one agent, a shared
                conversation and two deadlines. Customers see progress. Managers step in before
                anything is late.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button size="lg" asChild>
                  <Link href="/sign-up">Get started</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="#how">See how it works</Link>
                </Button>
              </div>
            </div>

            <div className="flex min-w-75 flex-1 basis-100 justify-center">
              <Card
                className="w-full max-w-115 rounded-2xl p-6 shadow-xl shadow-slate-900/10"
                aria-label="Example ticket"
              >
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-heading text-xl font-bold">RD-1042</span>
                    <span className="rounded-full bg-violet-100 px-3 py-1 text-[13px] font-semibold text-violet-700">
                      In Progress
                    </span>
                  </div>
                  <p className="text-base font-medium leading-snug">
                    Order 5821 says delivered but not received
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <div className="min-w-30 flex-1 rounded-lg bg-secondary p-3">
                      <div className="text-xs text-muted-foreground">Owner</div>
                      <div className="mt-0.5 font-semibold">Nadia R.</div>
                    </div>
                    <div className="min-w-30 flex-1 rounded-lg bg-secondary p-3">
                      <div className="text-xs text-muted-foreground">Priority</div>
                      <div className="mt-0.5 font-semibold">Medium</div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm">
                      <span>First reply</span>
                      <strong className="text-amber-700">Due soon</strong>
                    </div>
                    <div className="my-1.5 h-2 rounded-full bg-slate-200">
                      <div className="h-2 w-[88%] rounded-full bg-amber-700" />
                    </div>
                    <div className="text-[13px] text-muted-foreground">28 minutes left</div>
                  </div>
                  <div className="rounded-lg border border-violet-200 bg-violet-50 p-3 text-[13.5px] leading-snug text-violet-900">
                    <strong>AI suggestion (staff only):</strong> category Delivery. Possible
                    duplicate: RD-1051.
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-4 px-6 pb-10 pt-20 lg:px-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-2 text-3xl font-bold sm:text-4xl">
              One case, three people kept in the loop
            </h2>
            <p className="mb-8 max-w-2xl text-[17px] leading-relaxed text-muted-foreground">
              No more two agents each thinking the other has replied, and no more customers asking
              twice.
            </p>
            <div className="grid gap-5 md:grid-cols-3">
              {features.map((f) => (
                <Card key={f.title} className="rounded-2xl shadow-none">
                  <CardContent className="flex flex-col gap-2.5 p-6 pt-6">
                    <span className="self-start rounded-full bg-teal-100 px-2.5 py-1 text-[12.5px] font-semibold text-accent-foreground">
                      {f.who}
                    </span>
                    <h3 className="text-[21px] font-bold leading-snug">{f.title}</h3>
                    <p className="text-[15px] leading-relaxed text-slate-700">{f.text}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-4 px-6 py-10 lg:px-12">
          <div className="mx-auto max-w-6xl rounded-3xl bg-navy p-8 sm:p-12">
            <h2 className="mb-7 text-3xl font-bold text-white">How a ticket moves</h2>
            <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
              {steps.map((s, i) => (
                <li key={s.title} className="flex flex-col gap-2">
                  <span className="flex size-9 items-center justify-center rounded-full bg-teal-300 font-bold text-navy">
                    {i + 1}
                  </span>
                  <strong className="text-[17px] text-white">{s.title}</strong>
                  <span className="text-[14.5px] leading-relaxed text-slate-300">{s.text}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* AI */}
        <section id="ai" className="scroll-mt-4 px-6 py-10 lg:px-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-2 text-3xl font-bold">AI helps. People decide.</h2>
            <p className="mb-6 max-w-2xl text-[17px] leading-relaxed text-muted-foreground">
              Suggestions appear only for staff and never change a ticket on their own. An admin
              can switch AI off.
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {ai.map((a) => (
                <div
                  key={a.title}
                  className="rounded-xl border border-violet-200 bg-violet-50 p-5 text-violet-900"
                >
                  <strong className="text-base">{a.title}</strong>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed">{a.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Call to action */}
        <section className="px-6 pb-16 pt-10 lg:px-12">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5 rounded-3xl border border-teal-200 bg-accent p-8 sm:p-11">
            <div className="min-w-65 flex-1 basis-105">
              <h2 className="mb-1.5 text-3xl font-bold">Set up your support desk today</h2>
              <p className="text-base leading-relaxed text-slate-800">
                Create an account, invite your team, and publish your first help article.
              </p>
            </div>
            <Button size="lg" asChild>
              <Link href="/sign-up">Get started</Link>
            </Button>
          </div>
        </section>

        <Benefits />

        <Testimonials />

        <FAQ />
      </main>

      <footer className="border-t px-6 py-6 lg:px-12">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <Logo className="scale-90" />
          <span>Copyright by Team ResolveDesk</span>
        </div>
      </footer>
    </>
  );
}
