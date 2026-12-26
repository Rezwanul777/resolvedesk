"use client";

import Link from "next/link";

import CustomerFeatureShell from "@/components/customers/features/CustomerFeatureShell";
import { AttachmentList } from "@/components/tickets/attachments";
import { StatusBadge } from "@/components/tickets/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useTicket } from "@/hooks/use-tickets";
import type { Workspace } from "@/types/workspace";

function Conversation({ workspace, ticketId }: { workspace: Workspace; ticketId: string }) {
  const ticket = useTicket(workspace.id, ticketId);

  if (ticket.isPending) {
    return <div className="h-64 animate-pulse rounded-xl bg-white" aria-label="Loading ticket conversation" />;
  }
  if (ticket.isError) {
    return (
      <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        Could not load this ticket. {ticket.error.message}
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardContent className="flex flex-wrap items-start justify-between gap-4 p-5">
          <div>
            <p className="text-sm font-semibold text-slate-500">{ticket.data.ref}</p>
            <h2 className="mt-1 text-xl font-bold text-slate-950">{ticket.data.subject}</h2>
            <p className="mt-2 text-sm text-slate-500">
              Created {new Date(ticket.data.createdAt).toLocaleString()}
            </p>
          </div>
          <StatusBadge status={ticket.data.status} />
        </CardContent>
      </Card>

      <ol aria-label="Ticket conversation" className="space-y-4">
        {ticket.data.messages.map((message) => (
          <li key={message.id} className={`flex ${message.author.isStaff ? "justify-start" : "justify-end"}`}>
            <article className={`max-w-[85%] rounded-xl border p-4 ${
              message.author.isStaff ? "border-slate-200 bg-white" : "border-blue-900 bg-blue-950 text-white"
            }`}>
              <p className="text-sm font-semibold">{message.author.isStaff ? message.author.name : "You"}</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{message.body}</p>
              <AttachmentList items={message.attachments} />
              <time className="mt-2 block text-right text-xs opacity-70" dateTime={message.createdAt}>
                {new Date(message.createdAt).toLocaleString()}
              </time>
            </article>
          </li>
        ))}
      </ol>

      <Button asChild>
        <Link href="/customer/live-chat">Continue conversation</Link>
      </Button>
    </div>
  );
}

export default function CustomerTicketDetails({ ticketId }: { ticketId: string }) {
  return (
    <CustomerFeatureShell title="Ticket conversation" description="Your saved support conversation and current status.">
      {(workspace) => <Conversation workspace={workspace} ticketId={ticketId} />}
    </CustomerFeatureShell>
  );
}
