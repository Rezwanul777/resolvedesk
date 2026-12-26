import type { Priority } from "@/types/ticket";

/**
 * What the AI hands to a staff member. It is only a suggestion: the screens show it labelled
 * "AI suggestion" and nothing is sent, assigned or changed until a person does it.
 */
export type AiSuggestion = {
  summary: string;
  suggestedReply: string;
  suggestedPriority: Priority;
  priorityReason: string;
  relatedArticles: { id: string; title: string }[];
  generatedAt: string;
};

export type DeadlineClock =
  | { state: "RUNNING"; dueAt: string; windowMinutes: number }
  | { state: "PAUSED"; dueAt: string; reason: string }
  | { state: "DONE"; dueAt: string; doneAt: string; onTime: boolean }
  | { state: "STOPPED" };

export type TicketDeadlines = { firstReply: DeadlineClock; resolution: DeadlineClock };

/** The next deadline that still matters on a ticket (shown in the inbox). */
export type NextDue = { kind: "FIRST_REPLY" | "RESOLUTION"; dueAt: string; windowMinutes: number };

export type DeadlineLabel = "ON_TRACK" | "DUE_SOON" | "OVERDUE";

export const DEADLINE_LABEL_TEXT: Record<DeadlineLabel, string> = {
  ON_TRACK: "On track",
  DUE_SOON: "Due soon",
  OVERDUE: "Overdue",
};

/** Due soon = the last 20 percent of the time allowed. `now` comes from the caller (not read here). */
export function deadlineLabel(dueAt: string, windowMinutes: number, now: number): DeadlineLabel {
  const left = new Date(dueAt).getTime() - now;
  if (left < 0) return "OVERDUE";
  return left < windowMinutes * 60_000 * 0.2 ? "DUE_SOON" : "ON_TRACK";
}