"use client";

import Link from "next/link";
import { useState } from "react";
import { Headset, Send } from "lucide-react";

import CustomerFeatureShell from "@/components/customers/features/CustomerFeatureShell";
import { AttachmentList, AttachmentPicker } from "@/components/tickets/attachments";
import { StatusBadge } from "@/components/tickets/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useSendMessage, useTicket, useTickets } from "@/hooks/use-tickets";
import type { Workspace } from "@/types/workspace";

function LiveConversation({ workspace }: { workspace: Workspace }) {
  const [ticketId, setTicketId] = useState("");
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [clientMessageId, setClientMessageId] = useState(() => crypto.randomUUID());
  const tickets = useTickets(workspace.id, { page: 1, limit: 100 });
  const selected = tickets.data?.data.find((item) => item.id === ticketId) ?? tickets.data?.data[0];
  const ticket = useTicket(workspace.id, selected?.id ?? "", 5000);
  const send = useSendMessage();
  const readOnly = !ticket.isPending && !!ticket.data && (
    ticket.data.status === "RESOLVED" || ticket.data.status === "CLOSED"
  );

  function submit() {
    if (!selected || !body.trim() || readOnly) return;
    send.mutate(
      {
        workspaceId: workspace.id,
        ticketId: selected.id,
        body: body.trim(),
        clientMessageId,
        files,
      },
      {
        onSuccess: () => {
          setBody("");
          setFiles([]);
          setClientMessageId(crypto.randomUUID());
        },
      },
    );
  }

  return (
    <Card className="mx-auto max-w-4xl overflow-hidden border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white p-4">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-blue-950 p-3 text-white"><Headset size={22} aria-hidden="true" /></div>
          <div>
            <h2 className="font-bold text-slate-950">Ticket conversation</h2>
            <p className="text-xs text-slate-500">Updates refresh automatically every few seconds.</p>
          </div>
        </div>
        {selected && <StatusBadge status={selected.status} />}
      </div>

      <CardContent className="flex min-h-[520px] flex-col bg-slate-50 p-4">
        {tickets.isPending ? (
          <div className="h-24 animate-pulse rounded-xl bg-white" aria-label="Loading tickets" />
        ) : tickets.isError ? (
          <p role="alert" className="text-sm text-destructive">
            Could not load your tickets. {tickets.error.message}{" "}
            <button type="button" className="font-semibold underline" onClick={() => tickets.refetch()}>Retry</button>
          </p>
        ) : tickets.data.data.length === 0 ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-3">
            <p className="text-sm text-slate-600">Create a support ticket before starting a conversation.</p>
            <Button asChild><Link href="/customer/create-ticket">Create ticket</Link></Button>
          </div>
        ) : (
          <>
            <label htmlFor="chat-ticket" className="mb-4 text-sm font-semibold text-slate-800">
              Ticket
            </label>
            <select
              id="chat-ticket"
              className="mb-4 h-10 rounded-md border border-slate-200 bg-white px-3 text-sm"
              value={selected?.id ?? ""}
              onChange={(event) => setTicketId(event.target.value)}
            >
              {tickets.data.data.map((item) => (
                <option key={item.id} value={item.id}>{item.ref} · {item.subject}</option>
              ))}
            </select>

            {ticket.isPending ? (
              <div className="h-48 animate-pulse rounded-xl bg-white" aria-label="Loading conversation" />
            ) : ticket.isError ? (
              <p role="alert" className="text-sm text-destructive">
                Could not load this conversation. {ticket.error.message}
              </p>
            ) : (
              <>
                <div className="flex-1 space-y-4 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4" aria-live="polite">
                  {ticket.data.messages.map((message) => (
                    <article
                      key={message.id}
                      className={`flex ${message.author.isStaff ? "justify-start" : "justify-end"}`}
                    >
                      <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                        message.author.isStaff
                          ? "rounded-bl-sm border border-slate-200 bg-white text-slate-800"
                          : "rounded-br-sm bg-blue-950 text-white"
                      }`}>
                        <p className="mb-1 text-xs font-semibold">{message.author.isStaff ? message.author.name : "You"}</p>
                        <p className="whitespace-pre-wrap text-sm leading-6">{message.body}</p>
                        <AttachmentList items={message.attachments} />
                        <time className="mt-2 block text-right text-[10px] opacity-70" dateTime={message.createdAt}>
                          {new Date(message.createdAt).toLocaleString()}
                        </time>
                      </div>
                    </article>
                  ))}
                  {ticket.data.messages.length === 0 && (
                    <p className="py-12 text-center text-sm text-slate-500">No messages in this conversation yet.</p>
                  )}
                </div>

                {readOnly ? (
                  <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    This ticket is {ticket.data.status.toLowerCase()} and read-only.
                    {ticket.data.status === "RESOLVED" && (
                      <Link href="/customer/reopen-ticket" className="ml-1 font-semibold underline">
                        Request to reopen it
                      </Link>
                    )}
                  </div>
                ) : (
                  <form
                    className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-white p-3"
                    onSubmit={(event) => {
                      event.preventDefault();
                      submit();
                    }}
                  >
                    {send.isError && (
                      <p role="alert" className="text-sm text-destructive">
                        Message not sent. {send.error.message} Your text is still here; try again.
                      </p>
                    )}
                    <Input
                      value={body}
                      onChange={(event) => setBody(event.target.value)}
                      placeholder="Type your reply..."
                      aria-label="Message"
                      maxLength={5000}
                    />
                    <AttachmentPicker files={files} onChange={setFiles} disabled={send.isPending} />
                    <div className="flex justify-end">
                      <Button type="submit" disabled={!body.trim() || send.isPending} className="bg-blue-950 hover:bg-blue-900">
                        <Send className="mr-2 size-4" aria-hidden="true" />
                        {send.isPending ? "Sending…" : "Send message"}
                      </Button>
                    </div>
                  </form>
                )}
              </>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function LiveChatPage() {
  return (
    <CustomerFeatureShell
      title="Live Chat Support"
      description="Continue the saved conversation on one of your support tickets."
    >
      {(workspace) => <LiveConversation workspace={workspace} />}
    </CustomerFeatureShell>
  );
}
