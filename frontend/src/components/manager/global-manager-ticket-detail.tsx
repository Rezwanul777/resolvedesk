"use client";

import Link from "next/link";

import { WithGlobalManagerWorkspace } from "@/components/manager/global-manager-workspace";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { useGlobalManagerTicket, useUpdateGlobalManagerTicketStatus } from "@/hooks/use-manager-existing";
import type { TicketStatus } from "@/types/ticket";

function TicketDetail({ workspaceId, ticketId }: { workspaceId: string; ticketId: string }) {
  const ticket = useGlobalManagerTicket(workspaceId, ticketId);
  const changeStatus = useUpdateGlobalManagerTicketStatus(workspaceId, ticketId);

  if (ticket.isPending) {
    return <div className="h-96 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading ticket details" />;
  }
  if (ticket.isError) {
    return <p role="alert" className="text-sm text-destructive">Could not load ticket. {ticket.error.message}</p>;
  }

  const data = ticket.data;
  const ownerName = data.owner?.member.user.name ?? "Unassigned";

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/Manager/tickets" className="text-sm font-semibold text-primary hover:underline">Back to tickets</Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-950">{data.ref} · {data.subject}</h1>
          <p className="mt-1 text-sm text-slate-600">Ticket information from the selected workspace.</p>
        </div>
        <div className="w-full max-w-xs space-y-1.5">
          <label htmlFor="ticket-status" className="text-sm font-medium">Status</label>
          <Select
            id="ticket-status"
            value={data.status}
            disabled={changeStatus.isPending}
            onChange={(event) => changeStatus.mutate(event.target.value as TicketStatus)}
          >
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="WAITING_FOR_CUSTOMER">Waiting for customer</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </Select>
          {changeStatus.isError && <p role="alert" className="text-sm text-destructive">{changeStatus.error.message}</p>}
          {changeStatus.isPending && <p role="status" className="text-xs text-slate-500">Saving status…</p>}
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Conversation and activity</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {data.messages.map((message) => (
              <article key={message.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge>{message.visibility === "INTERNAL" ? "Internal note" : "Customer-visible reply"}</Badge>
                  <time className="text-xs text-slate-500" dateTime={message.createdAt}>
                    {new Date(message.createdAt).toLocaleString()}
                  </time>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-800">{message.body}</p>
                {message.attachments.length > 0 && (
                  <ul className="mt-3 list-inside list-disc text-xs text-slate-600">
                    {message.attachments.map((attachment) => <li key={attachment.id}>{attachment.fileName}</li>)}
                  </ul>
                )}
              </article>
            ))}
            {data.messages.length === 0 && <p className="text-sm text-slate-500">No conversation messages.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Ticket details</CardTitle></CardHeader>
          <CardContent className="space-y-4 text-sm">
            <Detail label="Requester" value={data.requester.user.name} />
            <Detail label="Requester email" value={data.requester.user.email} />
            <Detail label="Owner" value={ownerName} />
            <Detail label="Team" value={data.team?.name ?? "No team"} />
            <Detail label="Category" value={data.category?.name ?? "Uncategorized"} />
            <Detail label="Priority" value={data.priority} />
            <Detail label="Created" value={new Date(data.createdAt).toLocaleString()} />
            <Detail label="Last activity" value={new Date(data.lastActivityAt).toLocaleString()} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 break-words font-medium text-slate-900">{value}</p>
    </div>
  );
}

export function GlobalManagerTicketDetail({ ticketId }: { ticketId: string }) {
  return (
    <WithGlobalManagerWorkspace>
      {(workspace) => <TicketDetail workspaceId={workspace.id} ticketId={ticketId} />}
    </WithGlobalManagerWorkspace>
  );
}
