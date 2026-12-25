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
  | { state: "RUNNING"; dueAt: string }
  | { state: "PAUSED"; dueAt: string; reason: string }
  | { state: "DONE"; dueAt: string; doneAt: string; onTime: boolean }
  | { state: "STOPPED" };

export type TicketDeadlines = { firstReply: DeadlineClock; resolution: DeadlineClock };