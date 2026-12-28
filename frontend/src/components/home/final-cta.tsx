import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Section, SectionHeading } from "./section";
import { Button } from "@/components/ui/button";

/** Section 14: one last call to action. */
export function FinalCta() {
  return (
    <Section className="!pb-20">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-700 via-teal-600 to-violet-700 p-10 text-white sm:p-14">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="min-w-[260px] flex-1 basis-[420px]">
            <h2 className="mb-2 text-3xl font-bold sm:text-4xl">Set up your support desk today</h2>
            <p className="text-lg text-teal-50">Create an account, invite your team and publish your first help article.</p>
          </div>
          <Button size="lg" asChild className="bg-white text-teal-800 hover:bg-teal-50">
            <Link href="/sign-up">Get started <ArrowRight className="size-5" aria-hidden="true" /></Link>
          </Button>
        </div>
      </div>
    </Section>
  );
}