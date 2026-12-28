import Link from "next/link";
import { ArrowRight, Clock, ShieldCheck, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Section 1: the first screen. A promise, two buttons and a small live-looking ticket card. */
export function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-teal-50 via-white to-white px-6 pb-16 pt-14 lg:px-12 lg:pb-24 lg:pt-20">
      {/* Soft coloured glows and a faint grid. They are decoration only. */}
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 size-[420px] rounded-full bg-teal-300/30 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-10 size-[380px] rounded-full bg-violet-300/30 blur-3xl" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:linear-gradient(to_right,#cbd5e1_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e1_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]"
      />

      <div className="relative mx-auto flex max-w-6xl flex-wrap items-center gap-14">
        <div className="fade-up flex min-w-[300px] flex-1 basis-[480px] flex-col gap-6">
          <span className="inline-flex items-center gap-2 self-start rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold text-teal-800 shadow-sm ring-1 ring-teal-200">
            <Sparkles className="size-4" aria-hidden="true" /> Customer support and helpdesk
          </span>
          <h1 className="text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-[60px]">
            Every request gets an <span className="bg-gradient-to-r from-teal-600 to-violet-600 bg-clip-text text-transparent">owner</span> and a{" "}
            <span className="bg-gradient-to-r from-violet-600 to-teal-600 bg-clip-text text-transparent">deadline</span>.
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-slate-700">
            ResolveDesk gives each customer request a tracking number, one agent, a shared conversation and two deadlines.
            Customers see progress. Managers step in before anything is late.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" asChild className="shadow-lg shadow-teal-700/20">
              <Link href="/sign-up">
                Get started <ArrowRight className="size-5" aria-hidden="true" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="#how">See how it works</Link>
            </Button>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
            <li className="flex items-center gap-1.5"><ShieldCheck className="size-4 text-teal-700" aria-hidden="true" /> Private by design</li>
            <li className="flex items-center gap-1.5"><Clock className="size-4 text-teal-700" aria-hidden="true" /> Two deadlines on every ticket</li>
            <li className="flex items-center gap-1.5"><Sparkles className="size-4 text-teal-700" aria-hidden="true" /> People decide, AI suggests</li>
          </ul>
        </div>

        <div className="fade-up relative flex min-w-[300px] flex-1 basis-[400px] justify-center [animation-delay:150ms]">
          <div className="float w-full max-w-[460px] rounded-3xl border border-white bg-white/90 p-6 shadow-2xl shadow-slate-900/10 ring-1 ring-slate-200 backdrop-blur" role="img" aria-label="Example ticket RD-1042, in progress, first reply due in 28 minutes">
            <div className="flex flex-col gap-4" aria-hidden="true">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-heading text-xl font-bold">RD-1042</span>
                <span className="rounded-full bg-violet-100 px-3 py-1 text-[13px] font-semibold text-violet-700">In Progress</span>
              </div>
              <p className="text-base font-medium leading-snug">Order 5821 says delivered but not received</p>
              <div className="flex flex-wrap gap-3">
                <div className="min-w-[120px] flex-1 rounded-xl bg-secondary p-3">
                  <div className="text-xs text-muted-foreground">Owner</div>
                  <div className="mt-0.5 font-semibold">Nadia R.</div>
                </div>
                <div className="min-w-[120px] flex-1 rounded-xl bg-secondary p-3">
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
                  <div className="h-2 w-[88%] rounded-full bg-gradient-to-r from-amber-500 to-amber-700" />
                </div>
                <div className="text-[13px] text-muted-foreground">28 minutes left</div>
              </div>
              <div className="rounded-xl border border-violet-200 bg-violet-50 p-3 text-[13.5px] leading-snug text-violet-900">
                <strong>AI priority suggestion (staff only):</strong> High. The customer says they were charged twice.
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}