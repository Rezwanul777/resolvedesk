"use client";

import Link from "next/link";

import {
  WithGlobalManagerWorkspace,
} from "@/components/manager/global-manager-workspace";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGlobalManagerOverview } from "@/hooks/use-manager-existing";
import type { ManagerTicket } from "@/lib/manager-existing-api";

function statusLabel(status: ManagerTicket["status"]) {
  return status.replaceAll("_", " ").toLowerCase().replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
}

function DashboardContent({ workspaceId }: { workspaceId: string }) {
  const overview = useGlobalManagerOverview(workspaceId);

  if (overview.isPending) {
    return <div className="h-72 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading ticket overview" />;
  }
  if (overview.isError) {
    return <p role="alert" className="text-sm text-destructive">Could not load ticket overview. {overview.error.message}</p>;
  }

  const openCount = overview.data.byStatus.find((item) => item.status === "OPEN")?.count ?? 0;
  const inProgressCount = overview.data.byStatus.find((item) => item.status === "IN_PROGRESS")?.count ?? 0;
  const resolvedCount = overview.data.byStatus.find((item) => item.status === "RESOLVED")?.count ?? 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Manager Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">Live ticket totals from the selected workspace.</p>
        </div>
        <Button asChild>
          <Link href="/Manager/tickets">View tickets</Link>
        </Button>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="All tickets" value={overview.data.total} />
        <Metric label="Open" value={openCount} />
        <Metric label="In progress" value={inProgressCount} />
        <Metric label="Resolved" value={resolvedCount} />
      </section>

      <Card>
        <CardHeader><CardTitle>Recent tickets</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {overview.data.recent.length === 0 ? (
            <p className="text-sm text-slate-600">This workspace has no tickets yet.</p>
          ) : overview.data.recent.map((ticket) => (
            <Link
              key={ticket.id}
              href={`/Manager/tickets/${encodeURIComponent(ticket.id)}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
            >
              <span>
                <span className="block font-semibold text-slate-900">{ticket.ref} · {ticket.subject}</span>
                <span className="mt-1 block text-xs text-slate-500">
                  {ticket.category?.name ?? "Uncategorized"} · {ticket.priority.toLowerCase()} priority
                </span>
              </span>
              <Badge>{statusLabel(ticket.status)}</Badge>
            </Link>
          ))}
          <p className="text-xs text-slate-500">
            SLA, workload and time-based analytics are unavailable in the current backend API.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        <p className="mt-1 text-3xl font-bold text-slate-950">{value.toLocaleString()}</p>
      </CardContent>
    </Card>
  );
}

export function GlobalManagerDashboard() {
  return (
    <WithGlobalManagerWorkspace>
      {(workspace) => <DashboardContent workspaceId={workspace.id} />}
    </WithGlobalManagerWorkspace>
  );
}
