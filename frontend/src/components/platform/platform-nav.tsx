"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/platform", label: "Overview" },
  { href: "/platform/businesses", label: "Businesses" },
  { href: "/platform/admins", label: "Platform admins" },
  { href: "/platform/audit", label: "Audit log" },
];

export function PlatformNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Platform" className="mb-6 flex flex-wrap gap-2">
      {ITEMS.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={pathname === i.href ? "page" : undefined}
          className={cn(
            "rounded-md border px-4 py-2 text-sm font-semibold",
            pathname === i.href ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-secondary",
          )}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}