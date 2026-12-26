/**
 * MOCK TICKET API (frontend only), stored in localStorage like the other mock files.
 * It follows the same rules the backend guide asks for: one ticket per submission key,
 * one message per clientMessageId, 409 on a closed ticket, and customers see only their own cases.
 */
import type { Attachment, CustomerAttachment } from "@/types/attachment";
import { ApiError } from "@/lib/api-client";
import { getCurrentUser } from "@/lib/auth-mock";
import { activeCategories, allCategories, readConfig } from "@/lib/manager-store";

import { notify } from "@/lib/notify-store";
import { ensureCustomerMembership, findWorkspaceById } from "@/lib/workspaces-mock";
import type {
  Category,
  CreateTicketInput,
  Paged,
  SendMessageInput,
  RateTicketInput,
  TicketDetail,
  TicketListQuery,
  TicketMessage,
  Priority,
  TicketStatus,
  TicketSummary,
} from "@/types/ticket";
import { fakeUpload } from "./attachment";

type StoredTicket = {
  id: string;
  workspaceId: string;
  ref: string;
  subject: string;
  status: TicketStatus;
  requestedUrgency: string | null;
  categoryId: string;
  requesterId: string;
  createdAt: string;
  lastActivityAt: string;
  version: number;
  /** Set by staff. Until then it follows the customer's suggestion (or Medium). */
  priority?: Priority;
  assigneeId?: string | null;
  rating?: { stars: number; comment: string; ratedAt: string } | null;
};

type StoredMessage = {
  id: string;
  ticketId: string;
  body: string;
  createdAt: string;
  isInitial: boolean;
  authorName: string;
  isStaff: boolean;
  authorUserId: string | null;
  clientMessageId: string;
  /** Missing means PUBLIC. INTERNAL notes are never shown to customers. */
  visibility?: "PUBLIC" | "INTERNAL";
  /** Demo mode keeps only the file details. The real backend stores the files. */
  attachments?: Attachment[];
};

export type StoredActivity = { id: string; ticketId: string; text: string; createdAt: string };

type Db = {
  tickets: StoredTicket[];
  messages: StoredMessage[];
  counters: Record<string, number>;
  /** submission key -> ticket id */
  submissions: Record<string, string>;
  /** "Status changed", "Assigned to ..." and so on. Staff only. */
  activities?: StoredActivity[];
};

const DB_KEY = "resolvedesk.tickets";
const wait = (ms = 600) => new Promise((resolve) => setTimeout(resolve, ms));

const NORTHWIND = "ws-northwind";

const SEED: Db = {
  counters: { [NORTHWIND]: 41 },
  submissions: {},
  tickets: [
    {
      id: "t-41", workspaceId: NORTHWIND, ref: "NORTHWIND-00041",
      subject: "Order 5821 says delivered but I have not received it",
      status: "WAITING_FOR_CUSTOMER", requestedUrgency: "MEDIUM", categoryId: "cat-delivery",
      requesterId: "demo-maya", createdAt: "2026-12-21T09:00:00.000Z",
      lastActivityAt: "2026-12-21T11:20:00.000Z", version: 3, assigneeId: "demo-priya",
    },
    {
      id: "t-40", workspaceId: NORTHWIND, ref: "NORTHWIND-00040",
      subject: "I was charged twice for order 5790",
      status: "OPEN", requestedUrgency: "HIGH", categoryId: "cat-payment",
      requesterId: "demo-omar", createdAt: "2026-12-22T08:10:00.000Z",
      lastActivityAt: "2026-12-22T08:10:00.000Z", version: 1, assigneeId: null,
    },
    {
      id: "t-39", workspaceId: NORTHWIND, ref: "NORTHWIND-00039",
      subject: "Wrong item in my parcel",
      status: "IN_PROGRESS", requestedUrgency: "MEDIUM", categoryId: "cat-delivery",
      requesterId: "demo-lina", createdAt: "2026-12-20T13:00:00.000Z",
      lastActivityAt: "2026-12-22T09:30:00.000Z", version: 3, assigneeId: "demo-priya",
    },
    {
      id: "t-37", workspaceId: NORTHWIND, ref: "NORTHWIND-00037",
      subject: "How do I change the email on my account?",
      status: "OPEN", requestedUrgency: "LOW", categoryId: "cat-account",
      requesterId: "demo-omar", createdAt: "2026-12-19T10:45:00.000Z",
      lastActivityAt: "2026-12-19T10:45:00.000Z", version: 1, assigneeId: null,
    },
    {
      id: "t-35", workspaceId: NORTHWIND, ref: "NORTHWIND-00035",
      subject: "My refund has not arrived after 10 days",
      status: "WAITING_FOR_CUSTOMER", requestedUrgency: "URGENT", categoryId: "cat-payment",
      requesterId: "demo-lina", createdAt: "2026-12-12T09:15:00.000Z",
      lastActivityAt: "2026-12-18T16:00:00.000Z", version: 4, assigneeId: "demo-sam", priority: "URGENT",
    },
    {
      id: "t-38", workspaceId: NORTHWIND, ref: "NORTHWIND-00038",
      subject: "Where can I download last month's invoice?",
      status: "RESOLVED", requestedUrgency: "LOW", categoryId: "cat-payment",
      requesterId: "demo-maya", createdAt: "2026-12-14T08:30:00.000Z",
      lastActivityAt: "2026-12-14T10:05:00.000Z", version: 4,
    },
    {
      id: "t-30", workspaceId: NORTHWIND, ref: "NORTHWIND-00030",
      subject: "Please update my shipping address",
      status: "CLOSED", requestedUrgency: null, categoryId: "cat-account",
      requesterId: "demo-maya", createdAt: "2026-12-02T15:00:00.000Z",
      lastActivityAt: "2026-12-03T09:00:00.000Z", version: 5,
    },
  ],
  messages: [
    { id: "m-41-1", ticketId: "t-41", body: "My order 5821 says delivered, but I have not received it.", createdAt: "2026-12-21T09:00:00.000Z", isInitial: true, authorName: "Maya R.", isStaff: false, authorUserId: "demo-maya", clientMessageId: "seed-41-1" },
    { id: "m-41-2", ticketId: "t-41", body: "Hi Maya, could you confirm the delivery date shown in tracking for order 5821? I will use that to check the delivery record.", createdAt: "2026-12-21T11:20:00.000Z", isInitial: false, authorName: "Priya (Support)", isStaff: true, authorUserId: null, clientMessageId: "seed-41-2" },
    { id: "m-40-1", ticketId: "t-40", body: "My card was charged twice for order 5790. Both charges show on my statement.", createdAt: "2026-12-22T08:10:00.000Z", isInitial: true, authorName: "Omar K.", isStaff: false, authorUserId: "demo-omar", clientMessageId: "seed-40-1" },
    { id: "m-39-1", ticketId: "t-39", body: "I ordered a blue kettle but received a toaster.", createdAt: "2026-12-20T13:00:00.000Z", isInitial: true, authorName: "Lina S.", isStaff: false, authorUserId: "demo-lina", clientMessageId: "seed-39-1" },
    { id: "m-39-2", ticketId: "t-39", body: "Sorry about that, Lina. Could you send a photo of the label on the box?", createdAt: "2026-12-21T09:00:00.000Z", isInitial: false, authorName: "Priya Nair", isStaff: true, authorUserId: "demo-priya", clientMessageId: "seed-39-2" },
    { id: "m-39-3", ticketId: "t-39", body: "Here is the label: SKU TK-220.", createdAt: "2026-12-22T09:30:00.000Z", isInitial: false, authorName: "Lina S.", isStaff: false, authorUserId: "demo-lina", clientMessageId: "seed-39-3" },
    { id: "m-39-n", ticketId: "t-39", body: "SKU TK-220 is the toaster. Warehouse picked the wrong bin. Check with logistics before promising a replacement date.", createdAt: "2026-12-22T09:40:00.000Z", isInitial: false, authorName: "Priya Nair", isStaff: true, authorUserId: "demo-priya", clientMessageId: "seed-39-n", visibility: "INTERNAL" },
    { id: "m-37-1", ticketId: "t-37", body: "How do I change the email on my account?", createdAt: "2026-12-19T10:45:00.000Z", isInitial: true, authorName: "Omar K.", isStaff: false, authorUserId: "demo-omar", clientMessageId: "seed-37-1" },
    { id: "m-35-1", ticketId: "t-35", body: "I returned my order 10 days ago and the refund has not arrived.", createdAt: "2026-12-12T09:15:00.000Z", isInitial: true, authorName: "Lina S.", isStaff: false, authorUserId: "demo-lina", clientMessageId: "seed-35-1" },
    { id: "m-35-2", ticketId: "t-35", body: "Thanks Lina. Could you share the return tracking number so we can confirm we received it?", createdAt: "2026-12-18T16:00:00.000Z", isInitial: false, authorName: "Sam Okafor", isStaff: true, authorUserId: "demo-sam", clientMessageId: "seed-35-2" },
    { id: "m-38-1", ticketId: "t-38", body: "Where can I download last month's invoice?", createdAt: "2026-12-14T08:30:00.000Z", isInitial: true, authorName: "Maya R.", isStaff: false, authorUserId: "demo-maya", clientMessageId: "seed-38-1" },
    { id: "m-38-2", ticketId: "t-38", body: "You can find it under Account, then Billing. I have also emailed you a copy. Let us know if it is missing.", createdAt: "2026-12-14T10:05:00.000Z", isInitial: false, authorName: "Karim (Support)", isStaff: true, authorUserId: null, clientMessageId: "seed-38-2" },
    { id: "m-30-1", ticketId: "t-30", body: "Please update my shipping address to 12 Lake Road.", createdAt: "2026-12-02T15:00:00.000Z", isInitial: true, authorName: "Maya R.", isStaff: false, authorUserId: "demo-maya", clientMessageId: "seed-30-1" },
    { id: "m-30-2", ticketId: "t-30", body: "Done. Your new address is saved for future orders.", createdAt: "2026-12-03T09:00:00.000Z", isInitial: false, authorName: "Priya (Support)", isStaff: true, authorUserId: null, clientMessageId: "seed-30-2" },
  ],
};

export function readDb(): Db {
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (raw) {
      const db = JSON.parse(raw) as Db;
      // Data saved by an earlier step lacks the newer demo tickets: add them.
      for (const t of SEED.tickets) {
        if (!db.tickets.some((x) => x.id === t.id)) db.tickets.push(structuredClone(t));
      }
      for (const m of SEED.messages) {
        if (!db.messages.some((x) => x.id === m.id)) db.messages.push(structuredClone(m));
      }
      db.activities ??= [];
      return db;
    }
  } catch {
    /* fall through to the seed */
  }
  return structuredClone(SEED);
}

/** The people who should hear about a new ticket: the members of its category's team (default team as fallback). */
export function teamUserIds(workspaceId: string, categoryId: string): string[] {
  const config = readConfig(workspaceId);
  const category = config.categories.find((c) => c.id === categoryId);
  const team =
    config.teams.find((t) => t.id === category?.teamId) ?? config.teams.find((t) => t.isDefault);
  return team?.memberIds ?? [];
}

export function writeDb(db: Db) {
  window.localStorage.setItem(DB_KEY, JSON.stringify(db));
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new ApiError("You are not logged in. Please log in first.", { status: 401 });
  return user;
}

/** Every category of a business, including hidden ones (to show names on old tickets). */
export function categoriesFor(workspaceId: string): Category[] {
  return allCategories(workspaceId);
}

function toSummary(t: StoredTicket): TicketSummary {
  const category = categoriesFor(t.workspaceId).find((c) => c.id === t.categoryId) ?? null;
  return {
    id: t.id,
    ref: t.ref,
    subject: t.subject,
    status: t.status,
    createdAt: t.createdAt,
    lastActivityAt: t.lastActivityAt,
    category,
  };
}

function toMessage(m: StoredMessage): TicketMessage {
  return {
    id: m.id,
    body: m.body,
    createdAt: m.createdAt,
    isInitial: m.isInitial,
    author: { name: m.authorName, isStaff: m.isStaff },
    attachments: m.attachments ?? [],
  };
}

function ownTicket(db: Db, workspaceId: string, ticketId: string, userId: string) {
  // The same message for "not yours" and "does not exist", so nothing leaks.
  const ticket = db.tickets.find(
    (t) => t.id === ticketId && t.workspaceId === workspaceId && t.requesterId === userId,
  );
  if (!ticket) throw new ApiError("Ticket not found.", { status: 404, code: "TICKET_NOT_FOUND" });
  return ticket;
}

/** GET /workspaces/:workspaceId/categories */
export async function getCategories(workspaceId: string): Promise<Category[]> {
  await wait(250);
  return activeCategories(workspaceId);
}

/** POST /tickets */
export async function createTicket(input: CreateTicketInput): Promise<TicketSummary> {
  await wait(800);
  const user = await requireUser();
  const workspace = findWorkspaceById(input.workspaceId);
  if (!workspace || workspace.status !== "ACTIVE") {
    throw new ApiError("Business not found.", { status: 404, code: "WORKSPACE_NOT_FOUND" });
  }
  const db = readDb();

  // Same key again: return the first result, create nothing.
  const existingId = db.submissions[`${user.id}:${input.idempotencyKey}`];
  const existing = existingId ? db.tickets.find((t) => t.id === existingId) : null;
  if (existing) return toSummary(existing);

  const categories = activeCategories(input.workspaceId);
  const categoryId = input.categoryId ?? categories[0]?.id;
  if (!categories.some((c) => c.id === categoryId)) {
    throw new ApiError("Active category not found.", {
      status: 404,
      code: "CATEGORY_NOT_FOUND",
      fields: { categoryId: "Choose one of the categories in the list." },
    });
  }

  ensureCustomerMembership(input.workspaceId, user.id);
  const number = (db.counters[input.workspaceId] ?? 0) + 1;
  db.counters[input.workspaceId] = number;
  const now = new Date().toISOString();
  const ticket: StoredTicket = {
    id: crypto.randomUUID(),
    workspaceId: input.workspaceId,
    ref: `${workspace.slug.toUpperCase().replace(/[^A-Z0-9]+/g, "-")}-${String(number).padStart(5, "0")}`,
    subject: input.subject.trim(),
    status: "OPEN",
    requestedUrgency: input.requestedUrgency ?? null,
    categoryId,
    requesterId: user.id,
    createdAt: now,
    lastActivityAt: now,
    version: 1,
  };
  db.tickets.push(ticket);
  db.messages.push({
    id: crypto.randomUUID(),
    ticketId: ticket.id,
    body: input.body.trim(),
    createdAt: now,
    isInitial: true,
    authorName: user.name,
    isStaff: false,
    authorUserId: user.id,
    clientMessageId: crypto.randomUUID(),
    attachments: fakeUpload(input.files),
  });
  db.submissions[`${user.id}:${input.idempotencyKey}`] = ticket.id;
  writeDb(db);
  notify({
    workspaceId: ticket.workspaceId, ticketId: ticket.id, audience: "customer", userIds: [user.id],
    kind: "TICKET_CREATED", title: "We got your request", body: `${ticket.ref}: ${ticket.subject}`,
  });
  notify({
    workspaceId: ticket.workspaceId, ticketId: ticket.id, audience: "staff",
    userIds: teamUserIds(ticket.workspaceId, ticket.categoryId), exceptUserId: user.id,
    kind: "NEW_TICKET", title: "New ticket for your team", body: `${ticket.ref}: ${ticket.subject}`,
  });
  return toSummary(ticket);
}

/** GET /tickets/workspace/:workspaceId?page&limit&status&search  (a customer sees only their own) */
export async function listTickets(
  workspaceId: string,
  query: TicketListQuery,
): Promise<Paged<TicketSummary>> {
  await wait(400);
  const user = await requireUser();
  const search = query.search?.trim().toLowerCase();
  const all = readDb()
    .tickets.filter((t) => t.workspaceId === workspaceId && t.requesterId === user.id)
    .filter((t) => !query.status || t.status === query.status)
    .filter(
      (t) => !search || t.subject.toLowerCase().includes(search) || t.ref.toLowerCase().includes(search),
    )
    .sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt));
  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / query.limit));
  const page = Math.min(Math.max(query.page, 1), totalPages);
  return {
    data: all.slice((page - 1) * query.limit, page * query.limit).map(toSummary),
    meta: { page, limit: query.limit, total, totalPages },
  };
}

export async function listCustomerAttachments(
  workspaceId: string,
  query: { page: number; limit: number },
): Promise<Paged<CustomerAttachment>> {
  await wait(300);
  const user = await requireUser();
  const db = readDb();
  const tickets = db.tickets.filter(
    (ticket) => ticket.workspaceId === workspaceId && ticket.requesterId === user.id,
  );
  const ticketById = new Map(tickets.map((ticket) => [ticket.id, ticket]));
  const all = db.messages
    .filter((message) => ticketById.has(message.ticketId))
    .flatMap((message) => {
      const ticket = ticketById.get(message.ticketId);
      return (message.attachments ?? []).map((attachment): CustomerAttachment => ({
        id: attachment.id,
        fileName: attachment.name,
        contentType: attachment.type,
        byteSize: attachment.size,
        createdAt: message.createdAt,
        ticket: { id: ticket!.id, ref: ticket!.ref, subject: ticket!.subject },
        download: null,
      }));
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / query.limit));
  const page = Math.min(Math.max(query.page, 1), totalPages);
  return {
    data: all.slice((page - 1) * query.limit, page * query.limit),
    meta: { page, limit: query.limit, total, totalPages },
  };
}

/** GET /tickets/workspace/:workspaceId/:ticketId */
export async function getTicket(workspaceId: string, ticketId: string): Promise<TicketDetail> {
  await wait(400);
  const user = await requireUser();
  const db = readDb();
  const ticket = ownTicket(db, workspaceId, ticketId, user.id);
  const messages = db.messages
    .filter((m) => m.ticketId === ticket.id && m.visibility !== "INTERNAL")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map(toMessage);
  return {
    ...toSummary(ticket),
    version: ticket.version,
    messages,
    rating: ticket.rating ?? null,
    activities: (db.activities ?? [])
      .filter((activity) => activity.ticketId === ticket.id)
      .map((activity) => ({
        id: activity.id,
        action: activity.text,
        createdAt: activity.createdAt,
        oldValue: null,
        newValue: null,
      })),
  };
}

export async function reopenTicket(input: {
  workspaceId: string;
  ticketId: string;
  reason: string;
}): Promise<void> {
  await wait(500);
  const user = await requireUser();
  const db = readDb();
  const ticket = ownTicket(db, input.workspaceId, input.ticketId, user.id);
  if (ticket.status !== "RESOLVED") {
    throw new ApiError("Only resolved tickets can be reopened.", {
      status: 409,
      code: "TICKET_NOT_REOPENABLE",
    });
  }
  const now = new Date().toISOString();
  ticket.status = "OPEN";
  ticket.lastActivityAt = now;
  ticket.version += 1;
  ticket.rating = null;
  db.messages.push({
    id: crypto.randomUUID(),
    ticketId: ticket.id,
    body: input.reason.trim(),
    createdAt: now,
    isInitial: false,
    authorName: user.name,
    isStaff: false,
    authorUserId: user.id,
    clientMessageId: crypto.randomUUID(),
  });
  db.activities ??= [];
  db.activities.push({
    id: crypto.randomUUID(),
    ticketId: ticket.id,
    text: "Ticket reopened by you",
    createdAt: now,
  });
  writeDb(db);
  notify({
    workspaceId: ticket.workspaceId,
    ticketId: ticket.id,
    audience: "staff",
    userIds: ticket.assigneeId ? [ticket.assigneeId] : teamUserIds(ticket.workspaceId, ticket.categoryId),
    exceptUserId: user.id,
    kind: "TICKET_REPLY",
    title: "A customer reopened a ticket",
    body: `${ticket.ref}: ${ticket.subject}`,
  });
}

/** POST /tickets/workspace/:workspaceId/:ticketId/messages */
export async function sendMessage(input: SendMessageInput): Promise<TicketMessage> {
  await wait(600);
  const user = await requireUser();
  const db = readDb();
  const ticket = ownTicket(db, input.workspaceId, input.ticketId, user.id);

  // Same clientMessageId again: return the saved message, add nothing.
  const sent = db.messages.find(
    (m) => m.ticketId === ticket.id && m.authorUserId === user.id && m.clientMessageId === input.clientMessageId,
  );
  if (sent) return toMessage(sent);

  if (ticket.status === "CLOSED") {
    throw new ApiError("This ticket is closed. Start a new request instead.", {
      status: 409,
      code: "TICKET_CLOSED",
    });
  }
  const now = new Date().toISOString();
  const message: StoredMessage = {
    id: crypto.randomUUID(),
    ticketId: ticket.id,
    body: input.body.trim(),
    createdAt: now,
    isInitial: false,
    authorName: user.name,
    isStaff: false,
    authorUserId: user.id,
    clientMessageId: input.clientMessageId,
    attachments: fakeUpload(input.files),
  };
  db.messages.push(message);
  // A reply to "Waiting for you" resumes the work; a reply to Resolved asks for more help.
  if (ticket.status === "WAITING_FOR_CUSTOMER" || ticket.status === "RESOLVED") {
    ticket.status = "IN_PROGRESS";
    // The old rating belonged to the old answer.
    ticket.rating = null;
  }
  ticket.lastActivityAt = now;
  ticket.version += 1;
  writeDb(db);
  notify({
    workspaceId: ticket.workspaceId, ticketId: ticket.id, audience: "staff",
    userIds: ticket.assigneeId ? [ticket.assigneeId] : teamUserIds(ticket.workspaceId, ticket.categoryId),
    exceptUserId: user.id, kind: "TICKET_REPLY", title: `${user.name} replied`, body: `${ticket.ref}: ${ticket.subject}`,
  });
  return toMessage(message);
}

/** POST /tickets/workspace/:workspaceId/:ticketId/rating */
export async function rateTicket(input: RateTicketInput): Promise<void> {
  await wait(500);
  const user = await requireUser();
  const db = readDb();
  const ticket = ownTicket(db, input.workspaceId, input.ticketId, user.id);
  if (ticket.status !== "RESOLVED" && ticket.status !== "CLOSED") {
    throw new ApiError("You can rate a request after it is resolved.", { status: 409, code: "TICKET_NOT_RESOLVED" });
  }
  if (ticket.rating) {
    throw new ApiError("You already rated this request.", { status: 409, code: "ALREADY_RATED" });
  }
  if (!Number.isInteger(input.stars) || input.stars < 1 || input.stars > 5) {
    throw new ApiError("Choose 1 to 5 stars.", { status: 400, code: "VALIDATION_ERROR", fields: { stars: "Choose 1 to 5 stars." } });
  }
  ticket.rating = { stars: input.stars, comment: input.comment.trim().slice(0, 1000), ratedAt: new Date().toISOString() };
  ticket.version += 1;
  writeDb(db);
  notify({
    workspaceId: ticket.workspaceId, ticketId: ticket.id, audience: "staff",
    userIds: ticket.assigneeId ? [ticket.assigneeId] : teamUserIds(ticket.workspaceId, ticket.categoryId),
    kind: "TICKET_RATED", title: `Rated ${input.stars} out of 5`, body: `${ticket.ref}: ${ticket.subject}`,
  });
}