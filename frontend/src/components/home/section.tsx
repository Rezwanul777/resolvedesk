import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** The same heading block every home section uses, so the page feels like one design. */
export function SectionHeading({
  eyebrow,
  title,
  text,
  center = false,
  dark = false,
}: {
  eyebrow: string;
  title: string;
  text?: string;
  center?: boolean;
  dark?: boolean;
}) {
  return (
    <div className={cn("mb-10 flex max-w-2xl flex-col gap-3", center && "mx-auto items-center text-center [&>span]:self-center")}>
      <span
        className={cn(
          "self-start rounded-full px-3 py-1 text-[13px] font-semibold",
          dark ? "bg-white/10 text-teal-200" : "bg-teal-50 text-teal-800 ring-1 ring-teal-200",
        )}
      >
        {eyebrow}
      </span>
      <h2 className={cn("text-3xl font-bold leading-tight sm:text-4xl", dark && "text-white")}>{title}</h2>
      {text && <p className={cn("text-[17px] leading-relaxed", dark ? "text-slate-300" : "text-muted-foreground")}>{text}</p>}
    </div>
  );
}

/** A page-width section with room above and below. `id` lets the header links jump to it. */
export function Section({ id, className, children }: { id?: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} className={cn("scroll-mt-20 px-6 py-16 lg:px-12 lg:py-20", className)}>
      <div className="mx-auto max-w-6xl">{children}</div>
    </section>
  );
}