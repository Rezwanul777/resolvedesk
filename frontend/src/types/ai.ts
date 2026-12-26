/**
 * The one AI feature: priority prediction. It only suggests. The priority changes only when a
 * person accepts (a Manager) or asks and a Manager confirms (an agent).
 */
export type AiState = "QUEUED_OR_RUNNING" | "READY" | "NEEDS_REVIEW" | "OUTDATED" | "FAILED" | "ACCEPTED" | "DISMISSED";

/** In words, as the requirements doc lists them. */
export const AI_STATE_LABEL: Record<AiState, string> = {
  QUEUED_OR_RUNNING: "Working on it",
  READY: "Ready",
  NEEDS_REVIEW: "Needs review",
  OUTDATED: "Outdated: the customer wrote again",
  FAILED: "Failed",
  ACCEPTED: "Done",
  DISMISSED: "Dismissed",
};

export type Minutes = { firstReplyMinutes: number; resolveMinutes: number };

export type AiPriorityPayload = {
  priority: import("@/types/ticket").Priority;
  reason: string;
  /** Deadlines with the current priority and with the suggested one. */
  original: Minutes;
  suggested: Minutes;
  /** A request waiting for a Manager, if an agent already asked for this change. */
  pendingRequestId: string | null;
};

export type AiPriorityItem = {
  state: AiState;
  generatedAt: string | null;
  /** Present when state is READY, NEEDS_REVIEW or OUTDATED. */
  payload: AiPriorityPayload | null;
  error: string | null;
};

/** item = null means "Not requested". */
export type AiOverview = { item: AiPriorityItem | null; ticketVersion: number };

export type AiDecision =
  | { action: "accept" }
  | { action: "dismiss" }
  /** An agent asks; a Manager decides. (A Manager's own accept applies at once.) */
  | { action: "request_change" };

export type PriorityRequest = {
  id: string;
  ticketId: string;
  ticketRef: string;
  subject: string;
  currentPriority: import("@/types/ticket").Priority;
  requestedPriority: import("@/types/ticket").Priority;
  reason: string;
  requestedBy: string;
  requestedAt: string;
  /** The deadlines the ticket has now, and the ones it would get. */
  original: Minutes;
  requested: Minutes;
};

export type DeadlineClock =
  | { state: "RUNNING"; dueAt: string; warnMinutes: number }
  | { state: "PAUSED"; dueAt: string; reason: string }
  | { state: "DONE"; dueAt: string; doneAt: string; onTime: boolean }
  | { state: "STOPPED" };

export type TicketDeadlines = { firstReply: DeadlineClock; resolution: DeadlineClock };

/** The next deadline that still matters on a ticket (shown in the inbox). */
export type NextDue = { kind: "FIRST_REPLY" | "RESOLUTION"; dueAt: string; warnMinutes: number };

export type DeadlineLabel = "ON_TRACK" | "DUE_SOON" | "OVERDUE";

export const DEADLINE_LABEL_TEXT: Record<DeadlineLabel, string> = {
  ON_TRACK: "On track",
  DUE_SOON: "Due soon",
  OVERDUE: "Overdue",
};

/** Due soon = inside the warning time the Manager set. `now` comes from the caller (not read here). */
export function deadlineLabel(dueAt: string, warnMinutes: number, now: number): DeadlineLabel {
  const left = new Date(dueAt).getTime() - now;
  if (left < 0) return "OVERDUE";
  return left < warnMinutes * 60_000 ? "DUE_SOON" : "ON_TRACK";
}
