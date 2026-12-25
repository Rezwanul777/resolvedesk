"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Clock, PauseCircle, AlertTriangle } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { DEADLINE_LABEL_TEXT, deadlineLabel, type DeadlineClock, type TicketDeadlines } from "@/types/ai";

function span(ms: number): string {
  const m = Math.max(1, Math.round(Math.abs(ms) / 60_000));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ${m % 60} min`;
  const d = Math.floor(h / 24);
  return `${d} d ${h % 24} h`;
}

/** Meaning is in the words and the icon; colour only adds to it. */
function Row({ label, clock, now }: { label: string; clock: DeadlineClock; now: number }) {
  let icon = <Clock className="size-4" aria-hidden="true" />;
  let text = "";
  let tone = "text-foreground";
  if (clock.state === "STOPPED") {
    text = "Not needed. The ticket was closed without a reply.";
    tone = "text-muted-foreground";
  } else if (clock.state === "DONE") {
    icon = <CheckCircle2 className="size-4" aria-hidden="true" />;
    text = clock.onTime ? "Done on time" : "Done, but late";
    tone = clock.onTime ? "text-emerald-700" : "text-amber-800";
  } else if (clock.state === "PAUSED") {
    icon = <PauseCircle className="size-4" aria-hidden="true" />;
    text = `Paused. ${clock.reason}.`;
    tone = "text-muted-foreground";
  } else {
    const left = new Date(clock.dueAt).getTime() - now;
    const label = deadlineLabel(clock.dueAt, clock.windowMinutes, now);
    if (label === "OVERDUE") {
      icon = <AlertTriangle className="size-4" aria-hidden="true" />;
      text = `${DEADLINE_LABEL_TEXT[label]} by ${span(left)}`;
      tone = "text-red-700";
    } else {
      text = `${DEADLINE_LABEL_TEXT[label]}. ${span(left)} left`;
      if (label === "DUE_SOON") tone = "text-amber-800";
    }
  }
  return (
    <div>
      <p className="text-sm font-semibold text-muted-foreground">{label}</p>
      <p className={cn("flex items-center gap-1.5 text-[15px] font-semibold", tone)}>
        {icon}
        {text}
      </p>
      {clock.state !== "STOPPED" && (
        <p className="text-sm text-muted-foreground">Due {new Date(clock.dueAt).toLocaleString()}</p>
      )}
    </div>
  );
}

/** Live countdown for the two deadlines. It updates every 30 seconds. */
export function DeadlineCard({ deadlines }: { deadlines: TicketDeadlines }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-5">
        <h2 className="text-sm font-semibold text-muted-foreground">Deadlines</h2>
        <Row label="First reply" clock={deadlines.firstReply} now={now} />
        <Row label="Resolution" clock={deadlines.resolution} now={now} />
      </CardContent>
    </Card>
  );
}