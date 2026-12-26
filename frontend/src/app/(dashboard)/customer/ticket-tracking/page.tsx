"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Circle, Search } from "lucide-react";

import CustomerFeatureShell from "@/components/customers/features/CustomerFeatureShell";
import { StatusBadge } from "@/components/tickets/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useTicket, useTickets } from "@/hooks/use-tickets";
import { STATUS_LABEL, type TicketStatus } from "@/types/ticket";
import type { Workspace } from "@/types/workspace";

function activityStatus(value: unknown): TicketStatus | null {
  if (!value || typeof value !== "object" || !("status" in value)) return null;
  const status = value.status;
  return typeof status === "string" && status in STATUS_LABEL ? status as TicketStatus : null;
}

function Tracking({ workspace }: { workspace: Workspace }) {
  const [reference, setReference] = useState("");
  const [submittedReference, setSubmittedReference] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const tickets = useTickets(workspace.id, {
    page: 1,
    limit: 20,
    search: submittedReference || undefined,
  });
  const match = tickets.data?.data.find(
    (ticket) => ticket.ref.toLowerCase() === submittedReference.toLowerCase(),
  );
  const selected = tickets.data?.data.find((ticket) => ticket.id === selectedId)
    ?? match
    ?? tickets.data?.data[0];
  const detail = useTicket(workspace.id, selected?.id ?? "", 5000);

  function track() {
    setSubmittedReference(reference.trim());
    setSelectedId("");
  }

  return (
    <div className="space-y-6">
      <Card className="border-slate-200">
        <CardContent className="space-y-4 p-5">
          <label htmlFor="ticket-reference" className="block text-sm font-semibold text-slate-800">
            Search by ticket reference or subject
          </label>
          <form
            className="flex flex-col gap-3 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              track();
            }}
          >
            <Input
              id="ticket-reference"
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              placeholder="Example: NORTHWIND-00041"
            />
            <Button type="submit" disabled={!reference.trim()} className="bg-blue-950 hover:bg-blue-900">
              <Search className="mr-2 size-4" aria-hidden="true" />
              Track ticket
            </Button>
          </form>
          <p className="text-xs text-slate-500">Ticket details refresh automatically while this page is open.</p>
        </CardContent>
      </Card>

      {tickets.isPending ? (
        <div className="h-52 animate-pulse rounded-xl bg-white" aria-label="Searching tickets" />
      ) : tickets.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Could not search tickets. {tickets.error.message}{" "}
          <button type="button" className="font-semibold underline" onClick={() => tickets.refetch()}>Retry</button>
        </p>
      ) : tickets.data.data.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-slate-600">
            {submittedReference ? "No ticket matched that search." : "You do not have any tickets to track yet."}
          </CardContent>
        </Card>
      ) : (
        <>
          {tickets.data.data.length > 1 && (
            <label className="flex flex-wrap items-center gap-3 text-sm font-medium text-slate-700">
              Matching tickets
              <select
                className="h-10 min-w-64 rounded-md border border-slate-200 bg-white px-3"
                value={selected?.id ?? ""}
                onChange={(event) => setSelectedId(event.target.value)}
              >
                {tickets.data.data.map((ticket) => (
                  <option key={ticket.id} value={ticket.id}>{ticket.ref} · {ticket.subject}</option>
                ))}
              </select>
            </label>
          )}

          {detail.isPending ? (
            <div className="h-64 animate-pulse rounded-xl bg-white" aria-label="Loading ticket progress" />
          ) : detail.isError ? (
            <p role="alert" className="text-sm text-destructive">
              Could not load ticket progress. {detail.error.message}
            </p>
          ) : (
            <TrackingDetails ticket={detail.data} />
          )}
        </>
      )}
    </div>
  );
}

function TrackingDetails({
  ticket,
}: {
  ticket: NonNullable<ReturnType<typeof useTicket>["data"]>;
}) {
  const events = [
    {
      id: "created",
      title: "Ticket created",
      detail: "Your support request was received.",
      createdAt: ticket.createdAt,
    },
    ...(ticket.activities ?? []).map((activity) => {
      const newStatus = activityStatus(activity.newValue);
      return {
        id: activity.id,
        title: newStatus ? `Status changed to ${STATUS_LABEL[newStatus]}` : activity.action.replaceAll("_", " "),
        detail: activity.action === "TICKET_REOPENED"
          ? "Your request to reopen this ticket was recorded."
          : "The support team updated this ticket.",
        createdAt: activity.createdAt,
      };
    }),
    ...ticket.messages.map((message) => ({
      id: message.id,
      title: message.author.isStaff ? "Support team replied" : "Message sent",
      detail: message.body,
      createdAt: message.createdAt,
    })),
  ].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card className="border-slate-200">
          <CardContent className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Ticket reference</p>
                <h2 className="mt-1 text-2xl font-bold text-slate-950">{ticket.ref}</h2>
              </div>
              <StatusBadge status={ticket.status} />
            </div>
            <h3 className="mt-5 text-lg font-semibold text-slate-950">{ticket.subject}</h3>
            <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
              <Info label="Category" value={ticket.category?.name ?? "Uncategorized"} />
              <Info label="Created" value={new Date(ticket.createdAt).toLocaleString()} />
              <Info label="Last update" value={new Date(ticket.lastActivityAt).toLocaleString()} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader><CardTitle className="text-lg text-slate-950">Ticket activity</CardTitle></CardHeader>
          <CardContent>
            <ol className="space-y-0">
              {events.map((event, index) => (
                <li key={event.id} className="relative flex gap-4 pb-7 last:pb-0">
                  {index !== events.length - 1 && (
                    <span className="absolute left-4 top-8 h-full w-px bg-slate-200" aria-hidden="true" />
                  )}
                  <span className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    {index === events.length - 1
                      ? <Circle size={18} aria-hidden="true" />
                      : <CheckCircle2 size={18} aria-hidden="true" />}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-950">{event.title}</h3>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-600">{event.detail}</p>
                    <time className="mt-2 block text-xs text-slate-400" dateTime={event.createdAt}>
                      {new Date(event.createdAt).toLocaleString()}
                    </time>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <Card className="border-slate-200">
          <CardHeader><CardTitle className="text-lg">Current status</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <StatusBadge status={ticket.status} />
            <p>Progress is based on the status and public activity recorded by your support team.</p>
          </CardContent>
        </Card>
        <Button asChild variant="outline" className="w-full">
          <Link href={`/customer/tickets/${encodeURIComponent(ticket.id)}`}>Open conversation</Link>
        </Button>
        {ticket.status === "RESOLVED" && (
          <Button asChild className="w-full bg-blue-950 hover:bg-blue-900">
            <Link href="/customer/reopen-ticket">Request more help</Link>
          </Button>
        )}
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 font-semibold text-slate-900">{value}</p>
    </div>
  );
}

export default function TicketTrackingPage() {
  return (
    <CustomerFeatureShell
      title="Advanced Ticket Tracking"
      description="See the current status and public updates recorded on your support requests."
    >
      {(workspace) => <Tracking workspace={workspace} />}
    </CustomerFeatureShell>
  );
}
