"use client";

import { Loader2, Sparkles } from "lucide-react";

import { PriorityBadge } from "@/components/agent/priority-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAi, useDecideAi, useRequestAi } from "@/hooks/use-agent";
import { AI_STATE_LABEL } from "@/types/ai";
import { formatMinutes } from "@/types/manager";
import type { Priority } from "@/types/ticket";

/**
 * Staff-only AI priority prediction. The result is a suggestion: the priority changes only when a
 * Manager accepts, or an agent asks and a Manager confirms. The manual priority control keeps
 * working if the AI fails.
 */
export function AiPanel({
  workspaceId,
  ticketId,
  version,
  isManager,
  currentPriority,
}: {
  workspaceId: string;
  ticketId: string;
  version: number;
  isManager: boolean;
  currentPriority: Priority;
}) {
  const ai = useAi(workspaceId, ticketId, true);
  const request = useRequestAi(workspaceId, ticketId);
  const decide = useDecideAi(workspaceId, ticketId);

  // The Manager switched AI off: the panel disappears.
  if (ai.isError && (ai.error as { code?: string }).code === "AI_DISABLED") return null;

  const item = ai.data?.item ?? null;
  const p = item?.payload ?? null;
  const busy = request.isPending || item?.state === "QUEUED_OR_RUNNING";
  const same = !!p && p.priority === currentPriority;
  const go = (action: "accept" | "dismiss" | "request_change") =>
    decide.mutate({ decision: { action }, expectedVersion: ai.data?.ticketVersion ?? version });

  return (
    <Card>
      <CardContent className="flex flex-col gap-2.5 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
            <Sparkles className="size-4" aria-hidden="true" /> AI priority suggestion
          </h2>
          <span className="text-xs font-semibold text-muted-foreground" role="status">
            {item ? AI_STATE_LABEL[item.state] : "Not requested"}
          </span>
        </div>

        {!item && <p className="text-sm text-muted-foreground">Ask the AI which priority fits. You stay in charge: nothing changes until a person decides.</p>}
        {item?.state === "FAILED" && <p role="alert" className="text-sm text-destructive">{item.error ?? "It did not work."} You can still set the priority by hand.</p>}
        {item?.state === "OUTDATED" && <p className="text-sm text-muted-foreground">New customer text arrived. Ask again before you act on this.</p>}
        {decide.isError && <p role="alert" className="rounded-md bg-red-50 p-2.5 text-sm text-red-900">{decide.error.message}</p>}

        {p && item && (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold text-amber-900">AI suggestion. Check it before you use it.</p>
            <div className="flex items-center gap-2">
              <PriorityBadge priority={p.priority} />
              <span className="text-sm text-muted-foreground">now: {currentPriority.toLowerCase()}</span>
            </div>
            <p className="text-[15px]">{p.reason}</p>
            {!same && (
              <p className="text-sm text-muted-foreground">
                Deadlines now: first reply {formatMinutes(p.original.firstReplyMinutes)}, solution {formatMinutes(p.original.resolveMinutes)}.
                With this priority: {formatMinutes(p.suggested.firstReplyMinutes)} and {formatMinutes(p.suggested.resolveMinutes)}.
              </p>
            )}
            {p.pendingRequestId ? (
              <p role="status" className="text-sm font-semibold">Waiting for a Manager to decide.</p>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {same ? (
                  <span className="text-sm text-muted-foreground">The ticket already has this priority.</span>
                ) : item.state === "READY" || item.state === "NEEDS_REVIEW" ? (
                  <Button size="sm" disabled={decide.isPending} onClick={() => go(isManager ? "accept" : "request_change")}>
                    {isManager ? "Apply this priority" : "Ask a Manager to change it"}
                  </Button>
                ) : null}
                <Button size="sm" variant="ghost" onClick={() => go("dismiss")}>Dismiss</Button>
              </div>
            )}
          </div>
        )}

        <div>
          <Button variant="outline" size="sm" disabled={busy} onClick={() => request.mutate()}>
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {busy ? "Working…" : item?.state === "FAILED" ? "Retry" : item ? "Ask again" : "Ask AI"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
