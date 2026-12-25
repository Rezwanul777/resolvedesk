"use client";

import { WithGlobalManagerWorkspace } from "@/components/manager/global-manager-workspace";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGlobalManagerOverview } from "@/hooks/use-manager-existing";

function Analytics({ workspaceId }: { workspaceId: string }) {
  const overview = useGlobalManagerOverview(workspaceId);

  if (overview.isPending) {
    return <div className="h-72 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading ticket analytics" />;
  }
  if (overview.isError) {
    return <p role="alert" className="text-sm text-destructive">Could not load ticket analytics. {overview.error.message}</p>;
  }

  const maximum = Math.max(1, ...overview.data.byStatus.map((row) => row.count));
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-slate-950">Analytics &amp; Reports</h1>
        <p className="mt-1 text-sm text-slate-600">Current ticket counts from the selected workspace.</p>
      </header>
      <Card>
        <CardHeader><CardTitle>Tickets by status</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {overview.data.byStatus.map((row) => (
            <div key={row.status} className="grid grid-cols-[8rem_1fr_3rem] items-center gap-3 text-sm">
              <span>{row.status.replace(/_/g, " ").toLowerCase().replace(/(^|\s)\S/g, (letter) => letter.toUpperCase())}</span>
              <div className="h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                <div className="h-full rounded-full bg-blue-950" style={{ width: `${(row.count / maximum) * 100}%` }} />
              </div>
              <span className="text-right font-semibold">{row.count.toLocaleString()}</span>
            </div>
          ))}
          <p className="border-t border-slate-100 pt-4 text-sm text-slate-600">
            Total tickets: <strong>{overview.data.total.toLocaleString()}</strong>
          </p>
        </CardContent>
      </Card>
      <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        Date-range reports, SLA compliance, agent performance and customer-satisfaction analytics are unavailable in the current backend API.
      </p>
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <WithGlobalManagerWorkspace>
      {(workspace) => <Analytics workspaceId={workspace.id} />}
    </WithGlobalManagerWorkspace>
  );
}
