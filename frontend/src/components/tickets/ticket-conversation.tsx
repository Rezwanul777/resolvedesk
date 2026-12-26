"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Loader2, TriangleAlert } from "lucide-react";

import { AttachmentList, AttachmentPicker } from "@/components/tickets/attachments";
import { RatingCard } from "@/components/tickets/rating-card";
import { CustomerGate } from "@/components/tickets/customer-gate";
import { StatusBadge } from "@/components/tickets/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSendMessage, useTicket } from "@/hooks/use-tickets";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { REPLY_MAX } from "@/types/ticket";

const schema = z.object({
  body: z.string().trim().min(1, "Write a message first.").max(REPLY_MAX, `Use at most ${REPLY_MAX} characters.`),
});
type FormValues = z.infer<typeof schema>;

/** The first load shows the latest 50 messages; older ones load on request. */
const MESSAGE_PAGE = 50;

function Conversation({ slug, workspaceId, ticketId }: { slug: string; workspaceId: string; ticketId: string }) {
  const ticket = useTicket(workspaceId, ticketId);
  const send = useSendMessage();
  // One id per message. If sending fails the same id is reused, so a retry never duplicates.
  const [clientMessageId, setClientMessageId] = useState(() => crypto.randomUUID());
  const [files, setFiles] = useState<File[]>([]);
  const [notSolved, setNotSolved] = useState(false);
  const [shown, setShown] = useState(MESSAGE_PAGE);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { body: "" } });

  if (ticket.isPending) {
    return <div className="h-64 animate-pulse rounded-xl bg-secondary" aria-label="Loading" />;
  }
  if (ticket.isError) {
    const missing = ticket.error instanceof ApiError && (ticket.error.status === 404 || ticket.error.status === 403);
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 p-6" role="alert">
          <h1 className="text-2xl font-bold">{missing ? "You don't have access to this ticket" : "Something went wrong"}</h1>
          <p className="text-[15px] text-muted-foreground">
            {missing ? "It may belong to someone else, or it does not exist." : ticket.error.message}
          </p>
          <Button asChild variant="outline">
            <Link href={`/b/${slug}/tickets`}>Back to My Tickets</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const t = ticket.data;
  const closed = t.status === "CLOSED";

  function onSubmit({ body }: FormValues) {
    send.mutate(
      { workspaceId, ticketId, body, clientMessageId, files },
      {
        onSuccess: () => {
          reset();
          setFiles([]);
          setClientMessageId(crypto.randomUUID());
        },
      },
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href={`/b/${slug}/tickets`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> My Tickets
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-muted-foreground">
              {t.ref}
              {t.category ? ` · ${t.category.name}` : ""}
            </p>
            <h1 className="text-2xl font-bold leading-tight">{t.subject}</h1>
          </div>
          <StatusBadge status={t.status} />
        </div>
      </div>

      {t.status === "WAITING_FOR_CUSTOMER" && (
        <div role="status" className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <strong>The support team is waiting for your reply.</strong> Answer below so they can continue.
        </div>
      )}
      {t.status === "RESOLVED" && (
        <div role="status" className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-900">
          <strong>This request is marked resolved.</strong> If it is not solved, tell us what is still wrong
          and we will look at it again.
          <div className="mt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const box = document.getElementById("reply") as HTMLTextAreaElement | null;
                box?.focus();
                box?.scrollIntoView({ block: "center" });
                setNotSolved(true);
              }}
            >
              This is not solved
            </Button>
            {notSolved && <span className="ml-3">Write what is still wrong below, then send your reply.</span>}
          </div>
        </div>
      )}

      {t.messages.length > shown && (
        <div>
          <Button type="button" variant="outline" size="sm" onClick={() => setShown((n) => n + MESSAGE_PAGE)}>
            Show earlier messages ({t.messages.length - shown})
          </Button>
        </div>
      )}
      <ol className="flex flex-col gap-4" aria-label="Conversation">
        {t.messages.slice(-shown).map((m) => (
          <li key={m.id} className={cn("flex", m.author.isStaff ? "justify-start" : "justify-end")}>
            <div
              className={cn(
                "max-w-[85%] rounded-xl border p-4",
                m.author.isStaff ? "bg-card" : "border-teal-200 bg-accent",
              )}
            >
              <div className="mb-1 flex flex-wrap items-baseline gap-x-2 text-sm">
                <strong>{m.author.isStaff ? m.author.name : "You"}</strong>
                <span className="text-muted-foreground">{new Date(m.createdAt).toLocaleString()}</span>
              </div>
              <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{m.body}</p>
              <AttachmentList items={m.attachments} />
            </div>
          </li>
        ))}
      </ol>

      {(t.status === "RESOLVED" || t.status === "CLOSED") && (
        <RatingCard workspaceId={workspaceId} ticketId={ticketId} rating={t.rating} />
      )}

      {closed ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
            <p className="text-[15px] text-muted-foreground">
              This ticket is closed, so the conversation is read-only. If the problem comes back,
              start a new request.
            </p>
            <Button asChild>
              <Link href={`/b/${slug}/new`}>New request</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-5">
            <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3">
              {send.isError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-destructive"
                >
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>Your message was not sent.</strong> {send.error.message} Your text is
                    still here. Press Send to try again.
                  </span>
                </div>
              )}
              <Label htmlFor="reply">Your reply</Label>
              <Textarea id="reply" rows={4} aria-invalid={!!errors.body} {...register("body")} />
              {errors.body && <p className="text-sm text-destructive">{errors.body.message}</p>}
              <AttachmentPicker files={files} onChange={setFiles} disabled={send.isPending} />
              <div>
                <Button type="submit" disabled={send.isPending}>
                  {send.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                  {send.isPending ? "Sending…" : "Send reply"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/** /b/<slug>/tickets/<id> */
export function TicketConversation({ slug, ticketId }: { slug: string; ticketId: string }) {
  return (
    <CustomerGate slug={slug}>
      {(business) => <Conversation slug={slug} workspaceId={business.id} ticketId={ticketId} />}
    </CustomerGate>
  );
}