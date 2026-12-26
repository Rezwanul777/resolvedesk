"use client";

import Link from "next/link";

import CustomerFeatureShell from "@/components/customers/features/CustomerFeatureShell";
import { StatusBadge } from "@/components/tickets/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { useTickets } from "@/hooks/use-tickets";
import type { Workspace } from "@/types/workspace";

function Tickets({ workspace }: { workspace: Workspace }) {
  const tickets = useTickets(workspace.id, { page: 1, limit: 50 });

  if (tickets.isPending) {
    return <div className="h-48 animate-pulse rounded-xl bg-white" aria-label="Loading support history" />;
  }
  if (tickets.isError) {
    return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      Could not load your tickets. {tickets.error.message}
    </p>;
  }

  return (
    <Card>
      <CardContent className="p-0">
        {tickets.data.data.length === 0 ? (
          <p className="p-5 text-sm text-slate-600">You do not have any support tickets in this business.</p>
        ) : (
          <ul className="divide-y">
            {tickets.data.data.map((ticket) => (
              <li key={ticket.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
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
  );
}

export default function MyTicketsTable() {
  return (
    <CustomerFeatureShell
      title="My Tickets"
      description="Your saved support requests and their latest status."
    >
      {(workspace) => <Tickets workspace={workspace} />}
    </CustomerFeatureShell>
  );
}
