import type { Attachment } from "@/types/attachment";
export type TicketStatus = "OPEN" | "IN_PROGRESS" | "WAITING_FOR_CUSTOMER" | "RESOLVED" | "CLOSED";
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

/** Words shown to people. Status is always written, never only colored. */
export const STATUS_LABEL: Record<TicketStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  WAITING_FOR_CUSTOMER: "Waiting for you",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

export const STATUS_ORDER: TicketStatus[] = [
  "OPEN",
  "IN_PROGRESS",
  "WAITING_FOR_CUSTOMER",
  "RESOLVED",
  "CLOSED",
];

/** How urgent the customer says it is. Only a suggestion: the team sets the real priority. */
export const URGENCY_OPTIONS: { value: Priority; label: string }[] = [
  { value: "LOW", label: "Low: a general question" },
  { value: "MEDIUM", label: "Medium: something is not working" },
  { value: "HIGH", label: "High: I cannot do something important" },
  { value: "URGENT", label: "Urgent: my whole business is affected" },
];

/** The same status seen by the support team. */
export const STAFF_STATUS_LABEL: Record<TicketStatus, string> = {
  ...STATUS_LABEL,
  WAITING_FOR_CUSTOMER: "Waiting for customer",
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

export const PRIORITY_ORDER: Priority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

export type Category = { id: string; name: string };

/** The customer's rating of how their request was handled. */
export type TicketRating = { stars: number; comment: string; ratedAt: string };

export type RateTicketInput = { workspaceId: string; ticketId: string; stars: number; comment: string };

/** One row of My Tickets. This is the customer's view: no deadlines, owners or notes. */
export type TicketSummary = {
  id: string;
  ref: string;
  subject: string;
  status: TicketStatus;
  createdAt: string;
  lastActivityAt: string;
  category: Category | null;
};

/** A public message. Internal notes are never sent to customers. */
export type TicketMessage = {
  id: string;
  body: string;
  createdAt: string;
  isInitial: boolean;
  author: { name: string; isStaff: boolean };
  attachments: Attachment[];
};

export type TicketActivity = {
  id: string;
  action: string;
  createdAt: string;
  oldValue: unknown;
  newValue: unknown;
};

export type TicketDetail = TicketSummary & {
  /** Used by the next reply to detect a stale screen (the backend's version number). */
  version: number;
  messages: TicketMessage[];
  rating: TicketRating | null;
  activities?: TicketActivity[];
};

export type Paged<T> = {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export type TicketListQuery = {
  page: number;
  limit: number;
  status?: TicketStatus;
  search?: string;
};

export type CreateTicketInput = {
  workspaceId: string;
  subject: string;
  body: string;
  categoryId?: string;
  requestedUrgency?: Priority;
  /** One per form, so pressing Submit twice creates one ticket. */
  idempotencyKey: string;
  files?: File[];
};

export type SendMessageInput = {
  workspaceId: string;
  ticketId: string;
  body: string;
  /** One per message, so a retry never sends it twice. */
  clientMessageId: string;
  files?: File[];
};

export const SUBJECT_MIN = 3;
export const SUBJECT_MAX = 160;
export const BODY_MAX = 10000;
export const REPLY_MAX = 5000;