"use client";

import Link from "next/link";

import { BusinessSwitcher } from "@/components/business-switcher";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { useCurrentUser, useSignOut } from "@/hooks/use-auth";
import { ThemeToggle } from "./providers/theme-toggle";

const publicLinks = [
  { href: "/#features", label: "Features" },
  { href: "/#how", label: "How it works" },
  { href: "/#ai", label: "AI assistance" },
];

const customerLinks = [{ href: "/dashboard", label: "Dashboard" }];

export function SiteHeader() {
  const { data: user, isPending } = useCurrentUser();
  const signOut = useSignOut();
  const links = user?.role === "CUSTOMER" ? [...publicLinks, ...customerLinks] : publicLinks;

  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex min-h-18 max-w-7xl flex-wrap items-center gap-x-8 gap-y-2 px-6 py-2 lg:px-12">
        <Logo />
        <nav aria-label="Main" className="flex flex-1 flex-wrap gap-1">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-md px-3.5 py-3 text-[15px] hover:bg-secondary">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex flex-wrap items-center gap-2" aria-live="polite">
          <ThemeToggle />
          {isPending ? (
            <div className="h-11 w-40 animate-pulse rounded-md bg-secondary" aria-label="Checking sign-in" />
          ) : user ? (
            <>
              {user.role === "ADMIN" ? (
                <Button variant="ghost" asChild>
                  <Link href="/platform">Platform</Link>
                </Button>
              ) : (
                <Button variant="ghost" asChild>
                  <Link href="/businesses">My businesses</Link>
                </Button>
              )}
              <BusinessSwitcher />
              <NotificationBell />
              <Link href="/account" aria-label={`Your account, ${user.name}`} className="flex items-center gap-2.5 rounded-md px-1 py-1 text-[15px] font-medium hover:bg-secondary">
                <span className="flex size-9 items-center justify-center rounded-full bg-navy text-sm font-semibold text-white">
                  {user.name
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
                {user.name}
              </Link>
              <Button
                variant="outline"
                onClick={() => signOut.mutate()}
                disabled={signOut.isPending}
              >
                {signOut.isPending ? "Signing out…" : "Sign out"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link href="/sign-in">Sign in</Link>
              </Button>
              <Button asChild>
                <Link href="/sign-up">Create account</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}