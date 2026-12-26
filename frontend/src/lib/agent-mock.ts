/**
 * MOCK AGENT API (frontend only). It reads and writes the same localStorage data as
 * tickets-mock.ts, so a customer's reply shows up in the agent inbox and the other way round.
 *
 * Rules it follows (the same ones the backend guide asks for):
 *  - only an agent or manager of the business may use it (the super admin may not);
 *  - every change carries `expectedVersion`; a stale screen gets 409 VERSION_CONFLICT;
 *  - a status may only follow the allowed transitions;
 *  - one message per clientMessageId.
 */
import { ApiError } from "@/lib/api-client";
import { warnMinutesOf } from "@/types/manager";
import {
  categoriesFor,
  readDb,
  requireUser,
  writeDb,
  type StoredActivity,
} from "@/lib/tickets-mock";
import { fakeUpload } from "@/lib/attachment";
import { runDeadlineAlerts } from "@/lib/deadline-alerts";
import { notify } from "@/lib/notify-store";
import { readConfig } from "@/lib/manager-store";
import { findMockUserById } from "@/lib/auth-mock";
import { getStaffMembers, isStaffOf } from "@/lib/workspaces-mock";
import {
  STATUS_TRANSITIONS,
  type ChangeTicketInput,
  type SavedReply,
  type StaffListQuery,
  type StaffMember,
  type StaffReplyInput,
  type StaffMessage,
  type StaffTicketDetail,
  type StaffTicketSummary,
} from "@/types/agent";
import type { DeadlineClock, NextDue, TicketDeadlines } from "@/types/ai";
import { PRIORITY_ORDER, STAFF_STATUS_LABEL, type Paged, type Priority } from "@/types/ticket";

const wait = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms));

type Db = ReturnType<typeof readDb>;
type StoredTicket = Db["tickets"][number];
type StoredMessage = Db["messages"][number];

async function requireStaff(workspaceId: string) {
  const user = await requireUser();
  if (!isStaffOf(workspaceId, user.id)) {
    throw new ApiError("Forbidden. You don't have permission to access this resource.", {
      status: 403,
      code: "FORBIDDEN",
    });
  }
  return user;
}

function findTicket(db: Db, workspaceId: string, ticketId: string) {
  const ticket = db.tickets.find((t) => t.id === ticketId && t.workspaceId === workspaceId);
  if (!ticket) throw new ApiError("Ticket not found.", { status: 404, code: "TICKET_NOT_FOUND" });
  return ticket;
}

function checkVersion(ticket: StoredTicket, expected: number) {
  if (ticket.version !== expected) {
    throw new ApiError(
      "Someone else changed this ticket while you were looking at it. Reload to see the latest.",
      { status: 409, code: "VERSION_CONFLICT" },
    );
  }
}

function priorityOf(t: StoredTicket): Priority {
  return (t.priority ?? (t.requestedUrgency as Priority | null) ?? "MEDIUM") as Priority;
}

function personOf(id: string | null | undefined) {
  if (!id) return null;
  const user = findMockUserById(id);
  return user ? { id: user.id, name: user.name } : { id, name: "Former member" };
}

function toSummary(t: StoredTicket): StaffTicketSummary {
  const requester = findMockUserById(t.requesterId);
  return {
    id: t.id,
    ref: t.ref,
    subject: t.subject,
    status: t.status,
    priority: priorityOf(t),
    createdAt: t.createdAt,
    lastActivityAt: t.lastActivityAt,
    category: categoriesFor(t.workspaceId).find((c) => c.id === t.categoryId) ?? null,
    requester: {
      id: t.requesterId,
      name: requester?.name ?? "Customer",
      email: requester?.email ?? "",
    },
    assignee: personOf(t.assigneeId),
    nextDue: nextDueOf(t),
  };
}

/** The earliest running deadline. Counted in plain elapsed time in demo mode. */
function nextDueOf(t: StoredTicket): NextDue | null {
  const db = readDb();
  const clocks = deadlinesFor(db, t);
  const first = clocks.firstReply;
  const res = clocks.resolution;
  const times = readConfig(t.workspaceId).deadlines.byPriority[priorityOf(t)];
  if (first.state === "RUNNING") return { kind: "FIRST_REPLY", dueAt: first.dueAt, warnMinutes: warnMinutesOf(times, times.firstReplyMinutes) };
  if (res.state === "RUNNING") return { kind: "RESOLUTION", dueAt: res.dueAt, warnMinutes: warnMinutesOf(times, times.resolveMinutes) };
  return null;
}

function toMessage(m: StoredMessage): StaffMessage {
  return {
    id: m.id,
    body: m.body,
    createdAt: m.createdAt,
    isInitial: m.isInitial,
    visibility: m.visibility ?? "PUBLIC",
    author: { name: m.authorName, isStaff: m.isStaff },
    attachments: m.attachments ?? [],
  };
}

function log(db: Db, ticketId: string, text: string, at: string) {
  db.activities ??= [];
  const entry: StoredActivity = { id: crypto.randomUUID(), ticketId, text, createdAt: at };
  db.activities.push(entry);
}

function touch(ticket: StoredTicket, at: string) {
  ticket.lastActivityAt = at;
  ticket.version += 1;
}

/** GET /tickets/workspace/:wid  (staff view: every ticket of the business) */
export async function listStaffTickets(
  workspaceId: string,
  query: StaffListQuery,
): Promise<Paged<StaffTicketSummary>> {
  await wait(400);
  const user = await requireStaff(workspaceId);
  runDeadlineAlerts(workspaceId);
  const search = query.search?.trim().toLowerCase();
  const all = readDb()
    .tickets.filter((t) => t.workspaceId === workspaceId)
    .filter((t) => query.view !== "mine" || t.assigneeId === user.id)
    .filter((t) => query.view !== "unassigned" || !t.assigneeId)
    .filter((t) => !query.status || t.status === query.status)
    .filter((t) => !query.priority || priorityOf(t) === query.priority)
    .filter((t) => !query.categoryId || t.categoryId === query.categoryId)
    .filter((t) => !query.assigneeId || t.assigneeId === query.assigneeId)
    .filter(
      (t) => !search || t.subject.toLowerCase().includes(search) || t.ref.toLowerCase().includes(search),
    )
    // Most urgent first, then the most recently active.
    .sort(
      (a, b) =>
        PRIORITY_ORDER.indexOf(priorityOf(b)) - PRIORITY_ORDER.indexOf(priorityOf(a)) ||
        b.lastActivityAt.localeCompare(a.lastActivityAt),
    );
  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / query.limit));
  const page = Math.min(Math.max(query.page, 1), totalPages);
  return {
    data: all.slice((page - 1) * query.limit, page * query.limit).map(toSummary),
    meta: { page, limit: query.limit, total, totalPages },
  };
}

type DbTicket = Db["tickets"][number];

/** Plain elapsed time. The real backend applies working hours (see docs/backend-contract.md). */
function deadlinesFor(db: Db, ticket: DbTicket): TicketDeadlines {
  const cfg = readConfig(ticket.workspaceId).deadlines;
  const priority = (ticket.priority ?? ticket.requestedUrgency ?? "MEDIUM") as Priority;
  const times = cfg.byPriority[priority];
  const created = new Date(ticket.createdAt).getTime();
  const firstDue = new Date(created + times.firstReplyMinutes * 60_000).toISOString();
  const resolveDue = new Date(created + times.resolveMinutes * 60_000).toISOString();
  const closed = ticket.status === "RESOLVED" || ticket.status === "CLOSED";

  const firstReply = db.messages
    .filter((m) => m.ticketId === ticket.id && m.isStaff && m.visibility !== "INTERNAL")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];

  const first: DeadlineClock = firstReply
    ? { state: "DONE", dueAt: firstDue, doneAt: firstReply.createdAt, onTime: firstReply.createdAt <= firstDue }
    : closed
      ? { state: "STOPPED" }
      : { state: "RUNNING", dueAt: firstDue, warnMinutes: warnMinutesOf(times, times.firstReplyMinutes) };

  const resolution: DeadlineClock = closed
    ? { state: "DONE", dueAt: resolveDue, doneAt: ticket.lastActivityAt, onTime: ticket.lastActivityAt <= resolveDue }
    : cfg.pauseWhileWaiting && ticket.status === "WAITING_FOR_CUSTOMER"
      ? { state: "PAUSED", dueAt: resolveDue, reason: "Waiting for the customer" }
      : { state: "RUNNING", dueAt: resolveDue, warnMinutes: warnMinutesOf(times, times.resolveMinutes) };

  return { firstReply: first, resolution };
}

/** GET /tickets/workspace/:wid/:id  (staff view: includes internal notes and activity) */
export async function getStaffTicket(workspaceId: string, ticketId: string): Promise<StaffTicketDetail> {
  await wait(400);
  await requireStaff(workspaceId);
  const db = readDb();
  const ticket = findTicket(db, workspaceId, ticketId);
  return {
    ...toSummary(ticket),
    requestedUrgency: (ticket.requestedUrgency as Priority | null) ?? null,
    version: ticket.version,
    rating: ticket.rating ?? null,
    aiEnabled: readConfig(workspaceId).aiEnabled,
    deadlines: deadlinesFor(db, ticket),
    messages: db.messages
      .filter((m) => m.ticketId === ticket.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map(toMessage),
    activity: (db.activities ?? [])
      .filter((a) => a.ticketId === ticket.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

/** POST /tickets/workspace/:wid/:id/messages  (visibility PUBLIC or INTERNAL) */
export async function sendStaffMessage(input: StaffReplyInput): Promise<StaffMessage> {
  await wait(600);
  const user = await requireStaff(input.workspaceId);
  const db = readDb();
  const ticket = findTicket(db, input.workspaceId, input.ticketId);

  const sent = db.messages.find(
    (m) => m.ticketId === ticket.id && m.authorUserId === user.id && m.clientMessageId === input.clientMessageId,
  );
  if (sent) return toMessage(sent);

  checkVersion(ticket, input.expectedVersion);
  if (ticket.status === "CLOSED") {
    throw new ApiError("This ticket is closed. It cannot take new messages.", {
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
    isStaff: true,
    authorUserId: user.id,
    clientMessageId: input.clientMessageId,
    visibility: input.visibility,
    attachments: fakeUpload(input.files),
  };
  db.messages.push(message);

  if (input.visibility === "PUBLIC") {
    // The first public reply takes an unassigned ticket, and an Open ticket becomes In progress.
    if (!ticket.assigneeId) {
      ticket.assigneeId = user.id;
      log(db, ticket.id, `${user.name} took the ticket by replying.`, now);
    }
    if (ticket.status === "OPEN") {
      ticket.status = "IN_PROGRESS";
      log(db, ticket.id, `${user.name} changed the status to ${STAFF_STATUS_LABEL.IN_PROGRESS}.`, now);
    }
    const next = input.setStatus;
    if (next && next !== ticket.status && STATUS_TRANSITIONS[ticket.status].includes(next)) {
      ticket.status = next;
      log(db, ticket.id, `${user.name} changed the status to ${STAFF_STATUS_LABEL[next]}.`, now);
    }
  }
  touch(ticket, now);
  writeDb(db);
  if (input.visibility === "PUBLIC") {
    notify({
      workspaceId: ticket.workspaceId, ticketId: ticket.id, audience: "customer", userIds: [ticket.requesterId],
      kind: ticket.status === "RESOLVED" ? "TICKET_RESOLVED" : "TICKET_REPLY",
      title: ticket.status === "RESOLVED" ? "Your request was resolved" : `${user.name} replied`,
      body: `${ticket.ref}: ${ticket.subject}`,
    });
  }
  return toMessage(message);
}

/** PATCH /tickets/workspace/:wid/:id/status | /priority | /assignee */
export async function changeStaffTicket(input: ChangeTicketInput): Promise<StaffTicketSummary> {
  await wait(500);
  const user = await requireStaff(input.workspaceId);
  const db = readDb();
  const ticket = findTicket(db, input.workspaceId, input.ticketId);
  checkVersion(ticket, input.expectedVersion);
  const now = new Date().toISOString();
  const { change } = input;

  if (change.kind === "status") {
    if (!STATUS_TRANSITIONS[ticket.status].includes(change.status)) {
      throw new ApiError(
        `A ${STAFF_STATUS_LABEL[ticket.status].toLowerCase()} ticket cannot move to ${STAFF_STATUS_LABEL[change.status].toLowerCase()}.`,
        { status: 409, code: "INVALID_TRANSITION" },
      );
    }
    ticket.status = change.status;
    log(db, ticket.id, `${user.name} changed the status to ${STAFF_STATUS_LABEL[change.status]}.`, now);
  } else if (change.kind === "priority") {
    ticket.priority = change.priority;
    log(db, ticket.id, `${user.name} set the priority to ${change.priority.toLowerCase()}.`, now);
  } else {
    if (change.assigneeId && !getStaffMembers(input.workspaceId).some((m) => m.id === change.assigneeId)) {
      throw new ApiError("That person is not on the support team.", {
        status: 400,
        code: "ASSIGNEE_NOT_STAFF",
      });
    }
    ticket.assigneeId = change.assigneeId;
    const who = personOf(change.assigneeId);
    log(db, ticket.id, who ? `${user.name} assigned the ticket to ${who.name}.` : `${user.name} unassigned the ticket.`, now);
  }
  touch(ticket, now);
  writeDb(db);
  if (change.kind === "status" && (change.status === "RESOLVED" || change.status === "CLOSED")) {
    notify({
      workspaceId: ticket.workspaceId, ticketId: ticket.id, audience: "customer", userIds: [ticket.requesterId],
      kind: "TICKET_RESOLVED",
      title: change.status === "RESOLVED" ? "Your request was resolved" : "Your request was closed",
      body: `${ticket.ref}: tell us how we did.`,
    });
  }
  if (change.kind === "assignee" && change.assigneeId) {
    notify({
      workspaceId: ticket.workspaceId, ticketId: ticket.id, audience: "staff", userIds: [change.assigneeId],
      exceptUserId: user.id, kind: "TICKET_ASSIGNED", title: `${user.name} assigned you a ticket`,
      body: `${ticket.ref}: ${ticket.subject}`,
    });
  }
  return toSummary(ticket);
}

/** GET /workspaces/:wid/staff  (people a ticket can be assigned to) */
export async function getStaff(workspaceId: string): Promise<StaffMember[]> {
  await wait(250);
  await requireStaff(workspaceId);
  return getStaffMembers(workspaceId);
}


// Personal saved replies belong to one agent in one business. Shared ones are the Manager's.
type MyReply = SavedReply & { workspaceId: string; userId: string };
const MY_KEY = "resolvedesk.myreplies";

function readMine(): MyReply[] {
  try {
    const raw = window.localStorage.getItem(MY_KEY);
    if (raw) return JSON.parse(raw) as MyReply[];
  } catch {
    /* fall through */
  }
  return [];
}
const writeMine = (all: MyReply[]) => window.localStorage.setItem(MY_KEY, JSON.stringify(all));

/** GET /workspaces/:wid/saved-replies  -> shared replies plus my own (scope tells them apart) */
export async function getSavedReplies(workspaceId: string): Promise<SavedReply[]> {
  await wait(200);
  const user = await requireStaff(workspaceId);
  const shared = readConfig(workspaceId).savedReplies.map((r) => ({ id: r.id, title: r.title, body: r.body, scope: "SHARED" as const }));
  const mine = readMine()
    .filter((r) => r.workspaceId === workspaceId && r.userId === user.id)
    .map((r) => ({ id: r.id, title: r.title, body: r.body, scope: "PERSONAL" as const }));
  return [...shared, ...mine];
}

/** POST /workspaces/:wid/saved-replies/mine, PATCH .../mine/:id  { title, body } */
export async function saveMySavedReply(workspaceId: string, input: { id?: string; title: string; body: string }): Promise<void> {
  await wait(300);
  const user = await requireStaff(workspaceId);
  const title = input.title.trim();
  const body = input.body.trim();
  const fields: Record<string, string> = {};
  if (title.length < 2 || title.length > 60) fields.title = "Use 2 to 60 characters.";
  if (!body || body.length > 2000) fields.body = "Write the message (up to 2000 characters).";
  if (Object.keys(fields).length) throw new ApiError("Check the highlighted fields.", { status: 400, code: "VALIDATION_ERROR", fields });
  const all = readMine();
  const existing = input.id ? all.find((r) => r.id === input.id) : undefined;
  if (input.id && (!existing || existing.userId !== user.id || existing.workspaceId !== workspaceId)) {
    // Shared replies and other people's replies cannot be changed here.
    throw new ApiError("You can only change your own saved replies.", { status: 403, code: "FORBIDDEN" });
  }
  if (existing) Object.assign(existing, { title, body });
  else all.push({ id: crypto.randomUUID(), workspaceId, userId: user.id, title, body });
  writeMine(all);
}

/** DELETE /workspaces/:wid/saved-replies/mine/:id */
export async function deleteMySavedReply(workspaceId: string, id: string): Promise<void> {
  await wait(250);
  const user = await requireStaff(workspaceId);
  writeMine(readMine().filter((r) => !(r.id === id && r.userId === user.id && r.workspaceId === workspaceId)));
}
