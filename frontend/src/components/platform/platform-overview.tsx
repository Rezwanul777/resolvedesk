"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { PlatformNav } from "@/components/platform/platform-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useRequireUser } from "@/hooks/use-require-user";
import { getPlatformOverview } from "@/lib/platform-api";

function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-sm font-semibold text-muted-foreground">{label}</p>
        <p className="mt-1 text-[32px] font-bold leading-none">{value}</p>
        {hint && <p className="mt-1.5 text-sm text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

/** /platform  (super admin) */
export function PlatformOverviewPage() {
  const { isPending: checking, allowed } = useRequireUser("ADMIN");
  const overview = useQuery({ queryKey: ["platform", "overview"], queryFn: getPlatformOverview, enabled: allowed });

  if (checking) return <div className="h-32 animate-pulse rounded-xl bg-secondary" aria-label="Loading" />;
  if (!allowed) {
    return (
      <Card>
        <CardContent className="flex items-start gap-3 p-6" role="alert">
          <ShieldAlert className="mt-0.5 size-5 text-destructive" aria-hidden="true" />
          <div>
            <h1 className="text-xl font-bold">Platform admins only</h1>
            <p className="mt-1 text-[15px] text-muted-foreground">Your account does not have access to this page.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PlatformNav />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[30px] font-bold leading-tight">Platform overview</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">Numbers for the whole platform. You never see customer tickets or messages.</p>
        </div>
        <Button asChild><Link href="/platform/businesses">Manage businesses</Link></Button>
      </div>

      {overview.isPending ? (
        <div className="h-40 animate-pulse rounded-xl bg-background" aria-label="Loading" />
      ) : overview.isError ? (
        <p role="alert" className="text-destructive">{overview.error.message}</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Businesses" value={overview.data.businesses} hint={`${overview.data.active} active, ${overview.data.suspended} paused`} />
            <Stat label="Waiting for a manager" value={overview.data.pendingManagers} hint="Invitation not accepted yet" />
            <Stat label="Accounts" value={overview.data.accounts} />
            <Stat label="Tickets" value={overview.data.ticketsTotal} hint={`${overview.data.ticketsLast7Days} in the last 7 days`} />
          </div>
          <Card>
            <CardContent className="p-0">
              <h2 className="px-5 pt-5 text-lg font-bold">Newest businesses</h2>
              {overview.data.recentBusinesses.length === 0 ? (
                <p className="p-5 text-[15px] text-muted-foreground">No businesses yet.</p>
              ) : (
                <ul className="divide-y">
                  {overview.data.recentBusinesses.map((b) => (
                    <li key={b.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                      <span>
                        <span className="font-semibold">{b.name}</span>
                        <span className="block text-sm text-muted-foreground">/b/{b.slug} · created {new Date(b.createdAt).toLocaleDateString()}</span>
                      </span>
                      <Badge variant={b.status === "ACTIVE" ? "success" : "warning"}>{b.status === "ACTIVE" ? "Active" : "Paused"}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}