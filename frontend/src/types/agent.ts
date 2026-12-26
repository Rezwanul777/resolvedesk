import type { NextDue, TicketDeadlines } from "@/types/ai";
import type { Attachment } from "@/types/attachment";
import type { Category, Priority, TicketRating, TicketStatus } from "@/types/ticket";

/** The support team's view of a ticket. Customers never get these shapes. */
export type Person = { id: string; name: string };

export type StaffTicketSummary = {
  id: string;
  ref: string;
  subject: string;
  status: TicketStatus;
  priority: Priority;
  createdAt: string;
  lastActivityAt: string;
  category: Category | null;
  requester: Person & { email: string };
  assignee: Person | null;
  /** The deadline that matters next, or null when none is running. */
  nextDue: NextDue | null;
};

export type MessageVisibility = "PUBLIC" | "INTERNAL";

export type StaffMessage = {
  id: string;
  body: string;
  createdAt: string;
  isInitial: boolean;
  visibility: MessageVisibility;
  author: { name: string; isStaff: boolean };
  attachments: Attachment[];
};

export type ActivityEntry = { id: string; text: string; createdAt: string };

export type StaffTicketDetail = StaffTicketSummary & {
  /** The customer's own suggestion. The real priority is `priority`. */
  requestedUrgency: Priority | null;
  /** Sent back with every change. The backend answers 409 if someone else changed the ticket first. */
  version: number;
  messages: StaffMessage[];
  activity: ActivityEntry[];
  rating: TicketRating | null;
  /** False when the Manager switched AI off for this business. */
  aiEnabled: boolean;
  deadlines: TicketDeadlines;
};

/** "all" = every ticket, "mine" = assigned to me, "unassigned" = nobody has it yet. */
export type InboxView = "all" | "mine" | "unassigned";

export type StaffListQuery = {
  page: number;
  limit: number;
  view: InboxView;
  status?: TicketStatus;
  priority?: Priority;
  categoryId?: string;
  /** A person id. Combine with `view` "all". */
  assigneeId?: string;
  search?: string;
};

export type StaffReplyInput = {
  workspaceId: string;
  ticketId: string;
  body: string;
  visibility: MessageVisibility;
  /** One per message, so a retry never sends it twice. */
  clientMessageId: string;
  expectedVersion: number;
  /** Optional: move the ticket to this status in the same step (for example "Waiting for customer"). */
  setStatus?: TicketStatus;
  files?: File[];
};

export type TicketChangeInput =
  | { kind: "status"; status: TicketStatus }
  | { kind: "priority"; priority: Priority }
  | { kind: "assignee"; assigneeId: string | null };

export type ChangeTicketInput = {
  workspaceId: string;
  ticketId: string;
  expectedVersion: number;
  change: TicketChangeInput;
};

export type StaffMember = { id: string; name: string; roles: string[] };

/** SHARED are the Manager's, read-only for agents. PERSONAL are one agent's own. No scope means shared. */
export type SavedReplyScope = "SHARED" | "PERSONAL";
export type SavedReply = { id: string; title: string; body: string; scope?: SavedReplyScope };

/** A saved reply may hold blanks like {{order number}} that the agent must fill in before sending. */
export const PLACEHOLDER_PATTERN = /\{\{\s*([^{}]+?)\s*\}\}/g;

export function unfilledPlaceholders(text: string): string[] {
  return [...new Set([...text.matchAll(PLACEHOLDER_PATTERN)].map((m) => m[1]))];
}

/** Which statuses a ticket may move to from its current one. */
export const STATUS_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  OPEN: ["IN_PROGRESS", "WAITING_FOR_CUSTOMER", "RESOLVED"],
  IN_PROGRESS: ["WAITING_FOR_CUSTOMER", "RESOLVED"],
  WAITING_FOR_CUSTOMER: ["IN_PROGRESS", "RESOLVED"],
  RESOLVED: ["IN_PROGRESS", "CLOSED"],
  CLOSED: [],
};

export const STAFF_REPLY_MAX = 5000;
