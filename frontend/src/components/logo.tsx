import Link from "next/link";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export function Logo({ className, dark = false }: { className?: string; dark?: boolean }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2.5", className)} aria-label="ResolveDesk home">
      <span
        className={cn(
          "flex size-9 items-center justify-center rounded-lg",
          dark ? "bg-teal-300 text-navy" : "bg-primary text-primary-foreground",
        )}
      >
        <Check className="size-5" strokeWidth={3} aria-hidden="true" />
      </span>
      <span className={cn("font-heading text-[22px] font-bold", dark && "text-white")}>
        ResolveDesk
      </span>
    </Link>
  );
}
