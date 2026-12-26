"use client";

import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";

import CustomerFeatureShell from "@/components/customers/features/CustomerFeatureShell";
import { StatusBadge } from "@/components/tickets/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useTickets } from "@/hooks/use-tickets";
import type { TicketStatus } from "@/types/ticket";
import type { Workspace } from "@/types/workspace";

const PAGE_SIZE = 20;
const filters: { value: "ALL" | TicketStatus; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CLOSED", label: "Closed" },
];

function History({ workspace }: { workspace: Workspace }) {
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [status, setStatus] = useState<"ALL" | TicketStatus>("ALL");
  const [page, setPage] = useState(1);
  const tickets = useTickets(workspace.id, {
    page,
    limit: PAGE_SIZE,
    status: status === "ALL" ? undefined : status,
    search: submittedSearch || undefined,
  });

  function applySearch(value: string) {
    setPage(1);
    setSubmittedSearch(value.trim());
  }

  return (
    <div className="space-y-5">
      <Card className="border-slate-200">
        <CardContent className="flex flex-col gap-3 p-5 sm:flex-row">
          <form
            role="search"
            className="relative flex-1"
            onSubmit={(event) => {
              event.preventDefault();
              applySearch(search);
            }}
          >
            <Search className="absolute left-3 top-3 size-4 text-slate-400" aria-hidden="true" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search reference or subject..."
              aria-label="Search support history"
              className="pl-9"
            />
          </form>
          <div className="flex flex-wrap gap-2" aria-label="Filter by status">
            {filters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                aria-pressed={status === filter.value}
                onClick={() => {
                  setPage(1);
                  setStatus(filter.value);
                }}
                className={`rounded-lg px-3 py-2 text-sm font-medium ${
                  status === filter.value ? "bg-blue-950 text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {tickets.isPending ? (
        <div className="h-52 animate-pulse rounded-xl bg-white" aria-label="Loading support history" />
      ) : tickets.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Could not load support history. {tickets.error.message}{" "}
          <button type="button" className="font-semibold underline" onClick={() => tickets.refetch()}>
            Retry
          </button>
        </p>
      ) : tickets.data.data.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-slate-600">
            No support requests match these filters.
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="border-slate-200">
            <CardContent className="divide-y p-0">
              {tickets.data.data.map((ticket) => (
                <article key={ticket.id} className="flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-blue-900">{ticket.ref}</span>
                      {ticket.category && <span className="text-xs text-slate-500">{ticket.category.name}</span>}
                      <StatusBadge status={ticket.status} />
                    </div>
                    <h2 className="truncate font-semibold text-slate-950">{ticket.subject}</h2>
                    <p className="text-xs text-slate-500">
                      Created {new Date(ticket.createdAt).toLocaleString()} · Updated{" "}
                      {new Date(ticket.lastActivityAt).toLocaleString()}
                    </p>
                  </div>
                  <Button asChild variant="outline" className="shrink-0">
                    <Link href={`/customer/tickets/${encodeURIComponent(ticket.id)}`}>View conversation</Link>
                  </Button>
                </article>
              ))}
            </CardContent>
          </Card>
          <nav aria-label="Support history pages" className="flex items-center justify-between gap-3">
            <span className="text-sm text-slate-500">
              Page {tickets.data.meta.page} of {Math.max(1, tickets.data.meta.totalPages)} · {tickets.data.meta.total} tickets
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={page >= tickets.data.meta.totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </Button>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}

export default function SupportHistoryPage() {
  return (
    <CustomerFeatureShell
      title="Support History"
      description="Search your support requests and open their saved conversations."
    >
      {(workspace) => <History workspace={workspace} />}
    </CustomerFeatureShell>
  );
}
