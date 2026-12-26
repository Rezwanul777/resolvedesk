"use client";

import Link from "next/link";
import { useState } from "react";

import { StatusBadge } from "@/components/tickets/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrentUser } from "@/hooks/use-auth";
import { useTickets } from "@/hooks/use-tickets";
import { useMyWorkspaces } from "@/hooks/use-workspaces";

export default function CustomerDashboard() {
  const { data: user } = useCurrentUser();
  const mine = useMyWorkspaces();
  const [selectedId, setSelectedId] = useState("");
  const workspaces =
    mine.data
      ?.filter((membership) => membership.roles.includes("CUSTOMER"))
      .map((membership) => membership.workspace) ?? [];
  const workspace = workspaces.find((item) => item.id === selectedId) ?? workspaces[0];
  const tickets = useTickets(workspace?.id, { page: 1, limit: 5 });

  if (mine.isPending) {
    return <div className="h-64 animate-pulse rounded-2xl bg-white" aria-label="Loading customer dashboard" />;
  }
  if (mine.isError) {
    return <p role="alert" className="text-sm text-destructive">Could not load your businesses. {mine.error.message}</p>;
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-2xl bg-blue-950 p-6 text-white md:p-8">
        <div>
          <p className="text-sm font-semibold text-blue-200">Customer dashboard</p>
          <h1 className="mt-2 text-2xl font-bold md:text-3xl">
            Welcome back{user?.name ? `, ${user.name}` : ""}
          </h1>
          <p className="mt-2 text-sm text-blue-100">
            Your support requests are loaded from the selected business.
          </p>
        </div>
        <Button asChild className="bg-white font-bold text-blue-950 hover:bg-blue-50">
          <Link href="/customer/create-ticket">Create support ticket</Link>
        </Button>
      </header>

      {workspaces.length === 0 ? (
        <Card>
          <CardHeader><CardTitle>No customer business connected</CardTitle></CardHeader>
          <CardContent className="text-sm text-slate-600">
            Your account is not a customer member of a business yet. Ask the business team to add you.
          </CardContent>
        </Card>
      ) : (
        <>
          {workspaces.length > 1 && (
            <label className="flex flex-wrap items-center gap-3 text-sm font-medium text-slate-700">
              Business
              <select
                className="h-10 min-w-56 rounded-md border border-slate-200 bg-white px-3"
                value={workspace?.id ?? ""}
                onChange={(event) => setSelectedId(event.target.value)}
              >
                {workspaces.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardContent className="p-5">
                <p className="text-sm text-slate-500">Support requests</p>
                <p className="mt-1 text-3xl font-bold text-slate-950">
                  {tickets.isSuccess ? tickets.data.meta.total.toLocaleString() : "—"}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex h-full items-center justify-between gap-3 p-5">
                <div>
                  <p className="text-sm text-slate-500">Selected business</p>
                  <p className="mt-1 font-semibold text-slate-950">{workspace?.name}</p>
                </div>
                <Button asChild variant="outline"><Link href="/customer/support-history">Support history</Link></Button>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Recent support requests</CardTitle>
            </CardHeader>
            <CardContent>
              {tickets.isPending ? (
                <div className="h-24 animate-pulse rounded-xl bg-slate-100" aria-label="Loading requests" />
              ) : tickets.isError ? (
                <p role="alert" className="text-sm text-destructive">Could not load support requests. {tickets.error.message}</p>
              ) : tickets.data.data.length === 0 ? (
                <p className="text-sm text-slate-600">You do not have any requests in this business yet.</p>
              ) : (
                <ul className="divide-y">
                  {tickets.data.data.map((ticket) => (
                    <li key={ticket.id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <Link href={`/customer/tickets/${encodeURIComponent(ticket.id)}`} className="font-semibold text-slate-950 hover:underline">
                          {ticket.ref} · {ticket.subject}
                        </Link>
                        <p className="mt-1 text-xs text-slate-500">
                          Updated {new Date(ticket.lastActivityAt).toLocaleString()}
                        </p>
                      </div>
                      <StatusBadge status={ticket.status} />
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
