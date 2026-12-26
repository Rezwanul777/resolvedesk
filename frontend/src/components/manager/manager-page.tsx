"use client";

import Link from "next/link";
import { Lock, SearchX } from "lucide-react";

import { usePayNow } from "@/components/payment/use-pay-now";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useStaffBusiness } from "@/hooks/use-staff-business";
import { cn } from "@/lib/utils";
import type { PublicWorkspace } from "@/types/workspace";

export type ManagerSection =
  | "dashboard"
  | "tickets"
  | "approvals"
  | "members"
  | "teams"
  | "categories"
  | "deadlines"
  | "saved-replies"
  | "articles"
  | "settings";

const NAV: { key: ManagerSection; label: string; path: string }[] = [
  { key: "dashboard", label: "Dashboard", path: "/manager" },
  { key: "tickets", label: "All tickets", path: "/agent" },
  { key: "approvals", label: "Priority approvals", path: "/manager/approvals" },
  { key: "members", label: "Team members", path: "/manager/members" },
  { key: "teams", label: "Teams", path: "/manager/teams" },
  { key: "categories", label: "Categories", path: "/manager/categories" },
  { key: "deadlines", label: "Deadlines", path: "/manager/deadlines" },
  { key: "saved-replies", label: "Saved replies", path: "/manager/saved-replies" },
  { key: "articles", label: "Help articles", path: "/manager/articles" },
  { key: "settings", label: "Settings", path: "/manager/settings" },
];

type Props = {
  slug: string;
  active: ManagerSection;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: (ctx: { business: PublicWorkspace }) => React.ReactNode;
};

/**
 * The frame of every Manager screen: header, menu on the left, content on the right.
 * Only a Manager of the business gets in; anyone else sees a clear message.
 */
export function ManagerPage({ slug, active, title, subtitle, actions, children }: Props) {
  const { loading, business, isManager } = useStaffBusiness(slug);
  const pay = usePayNow();

  let body: React.ReactNode;
  if (loading) {
    body = <div className="h-48 animate-pulse rounded-xl bg-background" aria-label="Loading" />;
  } else if (business.isError || !business.data) {
    body = (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 p-6" role="alert">
          <span className="flex size-11 items-center justify-center rounded-full bg-red-50 text-destructive">
            <SearchX className="size-5" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-bold">We could not find this business</h1>
          <Button asChild variant="outline">
            <Link href="/">Go to home</Link>
          </Button>
        </CardContent>
      </Card>
    );
  } else if (!isManager) {
    body = (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 p-6" role="alert">
          <span className="flex size-11 items-center justify-center rounded-full bg-amber-50 text-amber-800">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-bold">This area is for managers</h1>
          <p className="text-[15px] text-muted-foreground">
            Only a manager of {business.data.name} can change its setup. Ask your manager if you need something changed.
          </p>
          <Button asChild variant="outline">
            <Link href={`/b/${slug}/agent`}>Go to the agent inbox</Link>
          </Button>
        </CardContent>
      </Card>
    );
  } else {
    body = (
      <>
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-[28px] font-bold leading-tight">{title}</h1>
            {subtitle && <p className="mt-1 text-[15px] text-muted-foreground">{subtitle}</p>}
          </div>
          {actions}
        </div>
        {business.data.status === "PENDING_PAYMENT" && (
          <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 p-4 text-amber-950">
            <p className="text-[15px]">
              <strong>The setup fee is not paid yet.</strong> Customers cannot reach {business.data.name} until it is paid. You can keep setting up meanwhile.
              {pay.error && <span className="block text-destructive">{pay.error}</span>}
            </p>
            <Button disabled={pay.pending} onClick={() => pay.payNow(business.data!.id)}>Pay with bKash</Button>
          </div>
        )}
        {children({ business: business.data })}
      </>
    );
  }

  const showMenu = !loading && !!business.data && isManager;
  return (
    <div className="min-h-screen bg-secondary">
      <SiteHeader />
      <div className={cn("mx-auto w-full max-w-6xl gap-8 px-6 py-8", showMenu && "md:grid md:grid-cols-[210px_1fr]")}>
        {showMenu && (
          <nav aria-label="Manager menu" className="mb-6 flex flex-wrap gap-1 md:mb-0 md:flex-col">
            <p className="w-full px-3 pb-2 text-sm font-semibold text-muted-foreground">{business.data?.name}</p>
            {NAV.map((item) => (
              <Link
                key={item.key}
                href={`/b/${slug}${item.path}`}
                aria-current={item.key === active ? "page" : undefined}
                className={cn(
                  "rounded-md px-3 py-2.5 text-[15px] font-medium",
                  item.key === active ? "bg-accent text-accent-foreground" : "hover:bg-background",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}
        <main className="min-w-0">{body}</main>
      </div>
    </div>
  );
}
