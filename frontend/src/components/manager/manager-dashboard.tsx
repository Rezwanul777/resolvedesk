"use client";

import { useState } from "react";
import Link from "next/link";

import { ErrorBanner, Skeleton } from "@/components/manager/bits";
import { SetupChecklist } from "@/components/manager/setup-checklist";
import { ManagerPage } from "@/components/manager/manager-page";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useDashboard, useMembers, useTeams } from "@/hooks/use-manager";
import { cn } from "@/lib/utils";
import { formatMinutes, type DashboardPeriod } from "@/types/manager";

function Kpi({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "bad" | "good" }) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-sm font-semibold text-muted-foreground">{label}</p>
        <p className={cn("mt-1 text-3xl font-bold", tone === "bad" && "text-destructive", tone === "good" && "text-green-700")}>{value}</p>
        {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

function Bars({ title, rows }: { title: string; rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-5">
        <h2 className="text-lg font-bold">{title}</h2>
        {rows.map((r) => (
          <div key={r.label} className="flex items-center gap-3 text-sm">
            <span className="w-32 shrink-0">{r.label}</span>
            <div className="h-3 flex-1 rounded-full bg-secondary" aria-hidden="true">
              <div className="h-3 rounded-full bg-primary" style={{ width: `${(r.value / max) * 100}%` }} />
            </div>
            <span className="w-8 shrink-0 text-right text-muted-foreground">{r.value}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function span(ms: number) {
  const minutes = Math.max(1, Math.round(ms / 60_000));
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  return `${Math.floor(minutes / 1440)} d ${Math.floor((minutes % 1440) / 60)} h`;
}

function Content({ slug, workspaceId }: { slug: string; workspaceId: string }) {
  const [period, setPeriod] = useState<DashboardPeriod>("7d");
  // Read once, so the page does not shift while it is open.
  const [now] = useState(() => Date.now());
  const [teamId, setTeamId] = useState("");
  const [agentId, setAgentId] = useState("");
  const teams = useTeams(workspaceId);
  const members = useMembers(workspaceId);
  const data = useDashboard(workspaceId, period, { teamId: teamId || undefined, agentId: agentId || undefined });

  return (
    <>
      <SetupChecklist slug={slug} workspaceId={workspaceId} />
      <div className="mb-5 flex flex-wrap gap-4">
        <div className="w-48">
          <Label htmlFor="period">Period</Label>
          <Select id="period" className="mt-1.5" value={period} onChange={(e) => setPeriod(e.target.value as DashboardPeriod)}>
            <option value="1d">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </Select>
        </div>
        <div className="w-48">
          <Label htmlFor="team">Team</Label>
          <Select id="team" className="mt-1.5" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
            <option value="">All teams</option>
            {teams.data?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        </div>
        <div className="w-48">
          <Label htmlFor="agent">Agent</Label>
          <Select id="agent" className="mt-1.5" value={agentId} onChange={(e) => setAgentId(e.target.value)}>
            <option value="">All agents</option>
            {members.data?.filter((m) => m.status === "ACTIVE").map((m) => <option key={m.id} value={m.id}>{m.name ?? m.email}</option>)}
          </Select>
        </div>
      </div>

      {data.isPending ? (
        <Skeleton className="h-96" />
      ) : data.isError ? (
        <ErrorBanner title="Could not load the dashboard." message={data.error.message} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi label="Open tickets" value={String(data.data.open)} hint={`${data.data.unassigned} unassigned`} />
            <Kpi
              label="Overdue"
              value={String(data.data.overdueFirstReply + data.data.overdueResolution)}
              hint={`${data.data.overdueFirstReply} first reply, ${data.data.overdueResolution} resolution`}
              tone={data.data.overdueFirstReply + data.data.overdueResolution > 0 ? "bad" : "good"}
            />
            <Kpi
              label="First reply on time"
              value={data.data.firstReplyOnTime === null ? "No data" : `${data.data.firstReplyOnTime}%`}
              hint="Tickets created in this period"
            />
            <Kpi
              label="Average resolution"
              value={data.data.averageResolutionMinutes === null ? "No data" : formatMinutes(data.data.averageResolutionMinutes)}
              hint="Resolved in this period"
            />
            <Kpi label="New tickets" value={String(data.data.created)} hint="Created in this period" />
            <Kpi label="Backlog" value={String(data.data.backlog)} hint="Still open, older than this period" tone={data.data.backlog > 0 ? "bad" : "good"} />
            <Kpi
              label="Customer rating"
              value={data.data.averageRating === null ? "No ratings yet" : `${data.data.averageRating} / 5`}
              hint={`${data.data.ratingCount} rating${data.data.ratingCount === 1 ? "" : "s"} in this period`}
            />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Bars title="Open tickets by person" rows={data.data.workload.map((w) => ({ label: w.name, value: w.open }))} />
            <Bars title="Tickets by status" rows={data.data.byStatus.map((s) => ({ label: s.status, value: s.count }))} />
          </div>

          <h2 className="mb-3 mt-8 text-lg font-bold">At risk or overdue</h2>
          {data.data.atRisk.length === 0 ? (
            <Card>
              <CardContent className="p-5 text-[15px] text-muted-foreground">Nothing is late or close to late. Good.</CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="overflow-x-auto p-0">
                <table className="w-full text-left text-[15px]">
                  <thead className="border-b text-sm text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Ticket</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Subject</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Deadline</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Owner</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.data.atRisk.map((r) => {
                      const diff = new Date(r.dueAt).getTime() - now;
                      const what = r.kind === "FIRST_REPLY" ? "First reply" : "Resolution";
                      return (
                        <tr key={`${r.id}-${r.kind}`}>
                          <td className="px-4 py-3.5">
                            <Link className="font-semibold text-primary hover:underline" href={`/b/${slug}/agent/tickets/${r.id}`}>
                              {r.ref}
                            </Link>
                          </td>
                          <td className="px-4 py-3.5">{r.subject}</td>
                          <td className="px-4 py-3.5">
                            <Badge variant={r.overdue ? "danger" : "warning"}>
                              {what} {r.overdue ? `overdue ${span(-diff)}` : `due in ${span(diff)}`}
                            </Badge>
                          </td>
                          <td className="px-4 py-3.5">{r.assignee ?? "Unassigned"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
          <p className="mt-4 text-sm text-muted-foreground">
            This page shows counts and deadlines only, never customer messages. Open a ticket to reassign it.
          </p>
        </>
      )}
    </>
  );
}

/** /b/<slug>/manager */
export function ManagerDashboard({ slug }: { slug: string }) {
  return (
    <ManagerPage slug={slug} active="dashboard" title="Dashboard" subtitle="How the support team is doing.">
      {({ business }) => <Content slug={slug} workspaceId={business.id} />}
    </ManagerPage>
  );
}
