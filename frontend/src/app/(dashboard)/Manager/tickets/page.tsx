"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { WithGlobalManagerWorkspace } from "@/components/manager/global-manager-workspace";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useGlobalManagerTickets } from "@/hooks/use-manager-existing";
import type { ManagerTicket } from "@/lib/manager-existing-api";
import type { TicketStatus } from "@/types/ticket";

const pageSize = 20;

function label(value: string) {
  return value.replace(/_/g, " ").toLowerCase().replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
}

function TicketList({ workspaceId }: { workspaceId: string }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [status, setStatus] = useState<TicketStatus | "">("");
  const tickets = useGlobalManagerTickets(workspaceId, {
    page,
    limit: pageSize,
    status: status || undefined,
    search: search || undefined,
  });

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-slate-950">All Tickets</h1>
        <p className="mt-1 text-sm text-slate-600">Ticket records loaded from the selected workspace.</p>
      </header>

      <form onSubmit={submitSearch} className="flex flex-wrap gap-3">
        <Input
          className="max-w-md"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search reference or subject"
          aria-label="Search tickets"
        />
        <Select
          className="w-full sm:w-56"
          value={status}
          onChange={(event) => {
            setPage(1);
            setStatus(event.target.value as TicketStatus | "");
          }}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="WAITING_FOR_CUSTOMER">Waiting for customer</option>
          <option value="RESOLVED">Resolved</option>
          <option value="CLOSED">Closed</option>
        </Select>
        <Button type="submit">Search</Button>
      </form>

      {tickets.isPending ? (
        <div className="h-72 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading tickets" />
      ) : tickets.isError ? (
        <p role="alert" className="text-sm text-destructive">Could not load tickets. {tickets.error.message}</p>
      ) : (
        <>
          <Card>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[760px] text-left text-sm">
                <caption className="sr-only">Workspace tickets</caption>
                <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3">Reference</th>
                    <th scope="col" className="px-4 py-3">Subject</th>
                    <th scope="col" className="px-4 py-3">Category</th>
                    <th scope="col" className="px-4 py-3">Priority</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                    <th scope="col" className="px-4 py-3">Last activity</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {tickets.data.data.map((ticket) => <TicketRow key={ticket.id} ticket={ticket} />)}
                  {tickets.data.data.length === 0 && (
                    <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">No matching tickets.</td></tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              {tickets.data.meta.total.toLocaleString()} ticket(s) · page {tickets.data.meta.page} of {Math.max(1, tickets.data.meta.totalPages)}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" disabled={page <= 1 || tickets.isFetching} onClick={() => setPage((value) => value - 1)}>
                Previous
              </Button>
              <Button variant="outline" disabled={page >= tickets.data.meta.totalPages || tickets.isFetching} onClick={() => setPage((value) => value + 1)}>
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function TicketRow({ ticket }: { ticket: ManagerTicket }) {
  return (
    <tr>
      <td className="px-4 py-3 font-semibold">{ticket.ref}</td>
      <td className="px-4 py-3">
        <Link className="font-semibold text-primary hover:underline" href={`/Manager/tickets/${encodeURIComponent(ticket.id)}`}>
          {ticket.subject}
        </Link>
      </td>
      <td className="px-4 py-3">{ticket.category?.name ?? "Uncategorized"}</td>
      <td className="px-4 py-3">{label(ticket.priority)}</td>
      <td className="px-4 py-3"><Badge>{label(ticket.status)}</Badge></td>
      <td className="px-4 py-3">{new Date(ticket.lastActivityAt).toLocaleString()}</td>
    </tr>
  );
}

export default function ManagerTicketsPage() {
  return (
    <WithGlobalManagerWorkspace>
      {(workspace) => <TicketList workspaceId={workspace.id} />}
    </WithGlobalManagerWorkspace>
  );
}
