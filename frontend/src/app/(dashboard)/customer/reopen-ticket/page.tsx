"use client";

import { useState } from "react";
import { CheckCircle2, Clock, RotateCcw } from "lucide-react";

import CustomerFeatureShell from "@/components/customers/features/CustomerFeatureShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useReopenTicket, useTickets } from "@/hooks/use-tickets";
import type { Workspace } from "@/types/workspace";

function ReopenTickets({ workspace }: { workspace: Workspace }) {
  const [selectedId, setSelectedId] = useState("");
  const [reason, setReason] = useState("");
  const [reopenedRef, setReopenedRef] = useState("");
  const tickets = useTickets(workspace.id, { page: 1, limit: 100, status: "RESOLVED" });
  const reopen = useReopenTicket();
  const selected = tickets.data?.data.find((ticket) => ticket.id === selectedId)
    ?? tickets.data?.data[0];

  function submit() {
    if (!selected || !reason.trim()) return;
    reopen.mutate(
      { workspaceId: workspace.id, ticketId: selected.id, reason: reason.trim() },
      {
        onSuccess: () => {
          setReopenedRef(selected.ref);
          setReason("");
        },
      },
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="border-slate-200 lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-lg text-slate-950">Resolved tickets</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {reopenedRef && (
            <p role="status" className="flex items-center gap-2 text-sm font-medium text-emerald-700">
              <CheckCircle2 size={17} /> {reopenedRef} is open again. Your reason was added to its conversation.
            </p>
          )}
          {tickets.isPending ? (
            <div className="h-24 animate-pulse rounded-xl bg-slate-100" aria-label="Loading resolved tickets" />
          ) : tickets.isError ? (
            <p role="alert" className="text-sm text-destructive">
              Could not load resolved tickets. {tickets.error.message}
            </p>
          ) : tickets.data.data.length === 0 ? (
            <p role="status" className="text-sm text-slate-600">There are no resolved tickets to reopen.</p>
          ) : (
            tickets.data.data.map((ticket) => (
              <button
                key={ticket.id}
                type="button"
                aria-pressed={selected?.id === ticket.id}
                onClick={() => {
                  setSelectedId(ticket.id);
                  setReopenedRef("");
                  reopen.reset();
                }}
                className={`w-full rounded-xl border p-4 text-left transition ${
                  selected?.id === ticket.id
                    ? "border-blue-950 bg-blue-50"
                    : "border-slate-200 hover:border-slate-400"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-950">{ticket.subject}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      {ticket.ref} · Last updated {new Date(ticket.lastActivityAt).toLocaleString()}
                    </p>
                  </div>
                  <Badge variant="neutral">Resolved</Badge>
                </div>
              </button>
            ))
          )}

          {selected && (
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <label htmlFor="reopen-reason" className="block text-sm font-semibold text-slate-800">
                What still needs attention?
              </label>
              <textarea
                id="reopen-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                rows={5}
                maxLength={5000}
                placeholder="Explain what is still unresolved..."
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-blue-950 focus:ring-2 focus:ring-blue-100"
              />
              {reopen.isError && (
                <p role="alert" className="text-sm text-destructive">
                  Could not reopen {selected.ref}. {reopen.error.message}
                </p>
              )}
              <Button
                type="button"
                onClick={submit}
                disabled={!reason.trim() || reopen.isPending || reopenedRef === selected.ref}
                className="bg-blue-950 hover:bg-blue-900"
              >
                <RotateCcw className="mr-2 size-4" aria-hidden="true" />
                {reopen.isPending ? "Reopening…" : "Reopen ticket"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="h-fit border-slate-200">
        <CardHeader><CardTitle className="text-lg">Reopen information</CardTitle></CardHeader>
        <CardContent className="space-y-4 text-sm text-slate-600">
          <div className="flex gap-3">
            <Clock className="size-5 shrink-0 text-blue-900" aria-hidden="true" />
            <p>Only resolved tickets can be reopened. Closed tickets need a new request.</p>
          </div>
          <p>Your reason will be sent to the support team and saved in the ticket conversation.</p>
          {selected && (
            <div className="rounded-xl bg-slate-100 p-3">
              <p className="font-semibold text-slate-900">Selected ticket</p>
              <p className="mt-1">{selected.ref}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function ReopenTicketPage() {
  return (
    <CustomerFeatureShell
      title="Reopen a Ticket"
      description="Request more help on a ticket that was resolved."
    >
      {(workspace) => <ReopenTickets workspace={workspace} />}
    </CustomerFeatureShell>
  );
}
