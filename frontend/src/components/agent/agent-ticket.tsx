"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, EyeOff, Loader2, RefreshCw, TriangleAlert } from "lucide-react";

import { AiPanel } from "@/components/agent/ai-panel";
import { DeadlineCard } from "@/components/agent/deadline-card";
import { AttachmentList, AttachmentPicker } from "@/components/tickets/attachments";
import { Stars } from "@/components/tickets/rating-card";
import { PriorityBadge } from "@/components/agent/priority-badge";
import { StaffGate } from "@/components/agent/staff-gate";
import { StatusBadge } from "@/components/tickets/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  useChangeStaffTicket,
  useSavedReplies,
  useSendStaffMessage,
  useStaffMembers,
  useStaffTicket,
} from "@/hooks/use-agent";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { STAFF_REPLY_MAX, STATUS_TRANSITIONS, type MessageVisibility, type TicketChangeInput } from "@/types/agent";
import type { User } from "@/types/auth";
import { PRIORITY_LABEL, PRIORITY_ORDER, STAFF_STATUS_LABEL, type Priority, type TicketStatus } from "@/types/ticket";

const schema = z.object({
  body: z.string().trim().min(1, "Write a message first.").max(STAFF_REPLY_MAX, `Use at most ${STAFF_REPLY_MAX} characters.`),
});
type FormValues = z.infer<typeof schema>;

function isConflict(error: unknown) {
  return error instanceof ApiError && error.status === 409 && error.code === "VERSION_CONFLICT";
}

function Workbench({ slug, workspaceId, ticketId, user }: { slug: string; workspaceId: string; ticketId: string; user: User }) {
  const ticket = useStaffTicket(workspaceId, ticketId);
  const staff = useStaffMembers(workspaceId);
  const saved = useSavedReplies(workspaceId);
  const send = useSendStaffMessage();
  const change = useChangeStaffTicket();

  const [mode, setMode] = useState<MessageVisibility>("PUBLIC");
  const [afterSend, setAfterSend] = useState<TicketStatus | "">("WAITING_FOR_CUSTOMER");
  // One id per message. If sending fails the same id is reused, so a retry never duplicates.
  const [clientMessageId, setClientMessageId] = useState(() => crypto.randomUUID());
  const [files, setFiles] = useState<File[]>([]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { body: "" } });

  if (ticket.isPending) {
    return <div className="h-64 animate-pulse rounded-xl bg-secondary" aria-label="Loading" />;
  }
  if (ticket.isError) {
    const missing = ticket.error instanceof ApiError && ticket.error.status === 404;
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 p-6" role="alert">
          <h1 className="text-2xl font-bold">{missing ? "Ticket not found" : "Something went wrong"}</h1>
          <p className="text-[15px] text-muted-foreground">{missing ? "It may have been removed." : ticket.error.message}</p>
          <Button asChild variant="outline">
            <Link href={`/b/${slug}/agent`}>Back to the inbox</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const t = ticket.data;
  const closed = t.status === "CLOSED";
  const nextStatuses = STATUS_TRANSITIONS[t.status];
  const conflict = isConflict(send.error) || isConflict(change.error);
  const changeError = change.isError && !isConflict(change.error) ? change.error.message : null;

  function applyChange(c: TicketChangeInput) {
    change.mutate({ workspaceId, ticketId, expectedVersion: t.version, change: c });
  }

  function onSubmit({ body }: FormValues) {
    send.mutate(
      {
        workspaceId,
        ticketId,
        body,
        visibility: mode,
        clientMessageId,
        files,
        expectedVersion: t.version,
        setStatus: mode === "PUBLIC" && afterSend ? afterSend : undefined,
      },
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
        <Link href={`/b/${slug}/agent`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true" /> Agent inbox
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-muted-foreground">
              {t.ref}
              {t.category ? ` · ${t.category.name}` : ""}
            </p>
            <h1 className="text-2xl font-bold leading-tight">{t.subject}</h1>
          </div>
          <div className="flex items-center gap-2">
            <PriorityBadge priority={t.priority} />
            <StatusBadge status={t.status} audience="staff" />
          </div>
        </div>
      </div>

      {conflict && (
        <div role="alert" className="flex items-start gap-2.5 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <RefreshCw className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            <strong>Someone else changed this ticket.</strong> We reloaded it, so what you see is
            up to date. Your text is still in the box. Check the latest activity, then try again.
          </span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="flex min-w-0 flex-col gap-6">
          <ol className="flex flex-col gap-4" aria-label="Conversation">
            {t.messages.map((m) => {
              const internal = m.visibility === "INTERNAL";
              return (
                <li key={m.id} className={cn("flex", m.author.isStaff ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[88%] rounded-xl border p-4",
                      internal ? "border-amber-300 bg-amber-50" : m.author.isStaff ? "border-teal-200 bg-accent" : "bg-card",
                    )}
                  >
                    <div className="mb-1 flex flex-wrap items-baseline gap-x-2 text-sm">
                      <strong>{m.author.name}</strong>
                      <span className="text-muted-foreground">{new Date(m.createdAt).toLocaleString()}</span>
                    </div>
                    {internal && (
                      <p className="mb-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-amber-900">
                        <EyeOff className="size-4" aria-hidden="true" /> Internal note. The customer cannot see this.
                      </p>
                    )}
                    <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{m.body}</p>
                    <AttachmentList items={m.attachments} />
                  </div>
                </li>
              );
            })}
          </ol>

          {closed ? (
            <Card>
              <CardContent className="p-5 text-[15px] text-muted-foreground">
                This ticket is closed, so it is read-only.
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-5">
                <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3">
                  <div role="tablist" aria-label="Message type" className="flex gap-2">
                    {(
                      [
                        ["PUBLIC", "Reply to customer"],
                        ["INTERNAL", "Internal note"],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        role="tab"
                        aria-selected={mode === value}
                        onClick={() => setMode(value)}
                        className={cn(
                          "h-10 cursor-pointer rounded-md border px-4 text-sm font-semibold",
                          mode === value
                            ? value === "INTERNAL"
                              ? "border-amber-400 bg-amber-100 text-amber-900"
                              : "border-primary bg-primary text-primary-foreground"
                            : "bg-background hover:bg-secondary",
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {send.isError && !isConflict(send.error) && (
                    <div role="alert" className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-destructive">
                      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <span>
                        <strong>Your message was not sent.</strong> {send.error.message} Your text is still here. Press Send to try again.
                      </span>
                    </div>
                  )}

                  {mode === "PUBLIC" && saved.data && saved.data.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="saved">Saved reply</Label>
                      <Select
                        id="saved"
                        value=""
                        onChange={(e) => {
                          const reply = saved.data?.find((r) => r.id === e.target.value);
                          if (reply) {
                            const current = getValues("body").trim();
                            setValue("body", current ? `${current}\n\n${reply.body}` : reply.body, { shouldValidate: true });
                          }
                        }}
                      >
                        <option value="">Insert a saved reply…</option>
                        {saved.data.map((r) => (
                          <option key={r.id} value={r.id}>{r.title}</option>
                        ))}
                      </Select>
                    </div>
                  )}

                  <Label htmlFor="reply">{mode === "INTERNAL" ? "Internal note (only the team sees it)" : "Your reply to the customer"}</Label>
                  <Textarea id="reply" rows={5} aria-invalid={!!errors.body} {...register("body")} />
                  {errors.body && <p className="text-sm text-destructive">{errors.body.message}</p>}
                  <AttachmentPicker files={files} onChange={setFiles} disabled={send.isPending} />

                  {mode === "PUBLIC" && (
                    <div className="flex flex-col gap-1.5 sm:max-w-xs">
                      <Label htmlFor="after">After sending</Label>
                      <Select id="after" value={afterSend} onChange={(e) => setAfterSend(e.target.value as TicketStatus | "")}>
                        <option value="">Keep the status</option>
                        {nextStatuses.map((s) => (
                          <option key={s} value={s}>Set to {STAFF_STATUS_LABEL[s]}</option>
                        ))}
                      </Select>
                    </div>
                  )}

                  <div>
                    <Button type="submit" disabled={send.isPending}>
                      {send.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                      {send.isPending ? "Sending…" : mode === "INTERNAL" ? "Add note" : "Send reply"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>

        <aside className="flex flex-col gap-4" aria-label="Ticket details">
          <DeadlineCard deadlines={t.deadlines} />
          {t.aiEnabled && (
            <AiPanel
              slug={slug}
              workspaceId={workspaceId}
              ticketId={ticketId}
              onUseDraft={(text) => {
                setMode("PUBLIC");
                setValue("body", text, { shouldValidate: true });
              }}
            />
          )}
          <Card>
            <CardContent className="flex flex-col gap-4 p-5">
              <div>
                <h2 className="text-sm font-semibold text-muted-foreground">Customer</h2>
                <p className="text-[15px] font-semibold">{t.requester.name}</p>
                <p className="break-all text-sm text-muted-foreground">{t.requester.email}</p>
                {t.requestedUrgency && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    They asked for: {PRIORITY_LABEL[t.requestedUrgency].toLowerCase()} urgency
                  </p>
                )}
              </div>

              {t.rating && (
                <div>
                  <h2 className="text-sm font-semibold text-muted-foreground">Customer rating</h2>
                  <Stars value={t.rating.stars} />
                  {t.rating.comment && <p className="mt-1 whitespace-pre-wrap text-sm">{t.rating.comment}</p>}
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="status">Status</Label>
                <Select
                  id="status"
                  value={t.status}
                  disabled={change.isPending || nextStatuses.length === 0}
                  onChange={(e) => applyChange({ kind: "status", status: e.target.value as TicketStatus })}
                >
                  <option value={t.status}>{STAFF_STATUS_LABEL[t.status]}</option>
                  {nextStatuses.map((s) => (
                    <option key={s} value={s}>{STAFF_STATUS_LABEL[s]}</option>
                  ))}
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="priority">Priority</Label>
                <Select
                  id="priority"
                  value={t.priority}
                  disabled={change.isPending || closed}
                  onChange={(e) => applyChange({ kind: "priority", priority: e.target.value as Priority })}
                >
                  {PRIORITY_ORDER.map((p) => (
                    <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>
                  ))}
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="assignee">Assigned to</Label>
                <Select
                  id="assignee"
                  value={t.assignee?.id ?? ""}
                  disabled={change.isPending || closed}
                  onChange={(e) => applyChange({ kind: "assignee", assigneeId: e.target.value || null })}
                >
                  <option value="">Unassigned</option>
                  {(staff.data ?? []).map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </Select>
                {t.assignee?.id !== user.id && !closed && (
                  <Button variant="outline" size="sm" disabled={change.isPending} onClick={() => applyChange({ kind: "assignee", assigneeId: user.id })}>
                    Assign to me
                  </Button>
                )}
              </div>

              {changeError && (
                <p role="alert" className="text-sm text-destructive">{changeError}</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <h2 className="mb-2 text-sm font-semibold text-muted-foreground">Activity</h2>
              {t.activity.length === 0 ? (
                <p className="text-sm text-muted-foreground">No changes yet.</p>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {t.activity.map((a) => (
                    <li key={a.id} className="text-sm">
                      <span>{a.text}</span>
                      <span className="block text-muted-foreground">{new Date(a.createdAt).toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

/** /b/<slug>/agent/tickets/<id> */
export function AgentTicket({ slug, ticketId }: { slug: string; ticketId: string }) {
  return (
    <StaffGate slug={slug}>
      {({ business, user }) => <Workbench slug={slug} workspaceId={business.id} ticketId={ticketId} user={user} />}
    </StaffGate>
  );
}