/**
 * MOCK AI (frontend only): priority prediction. It behaves like the planned backend job: a request
 * is accepted at once (202), takes a moment, then becomes Ready or Failed. Nothing is applied until
 * a person decides. To see a failure in the demo, put "fail" in a ticket's subject.
 */
import { ApiError } from "@/lib/api-client";
import { changeStaffTicket } from "@/lib/agent-mock";
import { readAi, writeAi, type StoredJob, type StoredPriorityRequest } from "@/lib/ai-store";
import { readConfig } from "@/lib/manager-store";
import { notify } from "@/lib/notify-store";
import { readDb, requireUser } from "@/lib/tickets-mock";
import { getStaffMembers, isManagerOf, isStaffOf } from "@/lib/workspaces-mock";
import type { AiDecision, AiOverview, AiPriorityItem, AiPriorityPayload, AiState, Minutes, PriorityRequest } from "@/types/ai";
import type { Priority } from "@/types/ticket";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const WORK_MS = 1500;

async function requireStaff(workspaceId: string) {
  const user = await requireUser();
  if (!isStaffOf(workspaceId, user.id)) {
    throw new ApiError("Forbidden. You don't have permission to access this resource.", { status: 403, code: "FORBIDDEN" });
  }
  return user;
}

function requireAiOn(workspaceId: string) {
  if (!readConfig(workspaceId).aiEnabled) {
    throw new ApiError("AI suggestions are switched off for this business.", { status: 409, code: "AI_DISABLED" });
  }
}

function findTicket(workspaceId: string, ticketId: string) {
  const ticket = readDb().tickets.find((t) => t.id === ticketId && t.workspaceId === workspaceId);
  if (!ticket) throw new ApiError("Ticket not found.", { status: 404, code: "TICKET_NOT_FOUND" });
  return ticket;
}

const priorityOf = (t: { priority?: string | null; requestedUrgency?: string | null }): Priority =>
  (t.priority ?? t.requestedUrgency ?? "MEDIUM") as Priority;

const customerMessages = (ticketId: string) => readDb().messages.filter((m) => m.ticketId === ticketId && !m.isStaff);

const minutesFor = (workspaceId: string, p: Priority): Minutes => readConfig(workspaceId).deadlines.byPriority[p];

/** What the "AI" found. The real backend asks the AI provider, sending this ticket's text only. */
function predict(workspaceId: string, ticketId: string): AiPriorityPayload {
  const ticket = findTicket(workspaceId, ticketId);
  const text = `${ticket.subject} ${customerMessages(ticketId).map((m) => m.body).join(" ")}`;
  const current = priorityOf(ticket);
  const urgentWord = /urgent|asap|immediately|emergency/i.test(text);
  const badWord = /broken|not working|charged twice|double charged|lost|never arrived/i.test(text);
  const priority: Priority = urgentWord ? "URGENT" : badWord ? "HIGH" : "MEDIUM";
  const reason = urgentWord
    ? "The customer says it is urgent."
    : badWord
      ? "Something is broken, lost or charged twice."
      : "Nothing suggests it cannot wait for the normal deadline.";
  const pending = readAi().requests.find((r) => r.ticketId === ticketId && r.status === "PENDING");
  return { priority, reason, original: minutesFor(workspaceId, current), suggested: minutesFor(workspaceId, priority), pendingRequestId: pending?.id ?? null };
}

function toItem(job: StoredJob): AiPriorityItem {
  let state: AiState;
  if (job.status === "RUNNING") state = Date.now() >= new Date(job.readyAt).getTime() ? "READY" : "QUEUED_OR_RUNNING";
  else if (job.status === "READY") state = "READY";
  else if (job.status === "FAILED") state = "FAILED";
  else if (job.status === "ACCEPTED") state = "ACCEPTED";
  else state = "DISMISSED";
  if (state === "READY" && customerMessages(job.ticketId).length > job.customerMessages) state = "OUTDATED";
  let payload = (job.payload as AiPriorityPayload | null) ?? null;
  if (payload) {
    const pending = readAi().requests.find((r) => r.ticketId === job.ticketId && r.status === "PENDING");
    payload = { ...payload, pendingRequestId: pending?.id ?? null };
  }
  const show = state === "READY" || state === "OUTDATED";
  return { state, generatedAt: state === "QUEUED_OR_RUNNING" ? null : job.readyAt, payload: show ? payload : null, error: job.error };
}

/** Settles jobs whose time has come. */
function settle(workspaceId: string) {
  const db = readAi();
  let changed = false;
  for (const job of db.jobs) {
    if (job.status !== "RUNNING" || Date.now() < new Date(job.readyAt).getTime()) continue;
    const ticket = readDb().tickets.find((t) => t.id === job.ticketId);
    if (!ticket || ticket.workspaceId !== workspaceId) continue;
    if (/fail/i.test(ticket.subject)) {
      job.status = "FAILED";
      job.error = "The AI service did not answer. Nothing was changed.";
    } else {
      job.status = "READY";
      job.payload = predict(workspaceId, job.ticketId);
    }
    changed = true;
  }
  if (changed) writeAi(db);
}

/** GET /tickets/workspace/:wid/:id/ai/priority */
export async function getAi(workspaceId: string, ticketId: string): Promise<AiOverview> {
  await wait(250);
  await requireStaff(workspaceId);
  requireAiOn(workspaceId);
  const ticket = findTicket(workspaceId, ticketId);
  settle(workspaceId);
  const job = [...readAi().jobs].reverse().find((j) => j.ticketId === ticketId);
  return { item: job ? toItem(job) : null, ticketVersion: ticket.version };
}

/** POST /tickets/workspace/:wid/:id/ai/priority  (Idempotency-Key) -> 202 */
export async function requestAi(workspaceId: string, ticketId: string, idempotencyKey: string): Promise<void> {
  await wait(300);
  await requireStaff(workspaceId);
  requireAiOn(workspaceId);
  findTicket(workspaceId, ticketId);
  const db = readAi();
  if (db.jobs.some((j) => j.idempotencyKey === idempotencyKey)) return;
  if (db.jobs.some((j) => j.ticketId === ticketId && j.status === "RUNNING")) return;
  const now = Date.now();
  db.jobs.push({
    ticketId, feature: "PRIORITY", status: "RUNNING", requestedAt: new Date(now).toISOString(), readyAt: new Date(now + WORK_MS).toISOString(),
    customerMessages: customerMessages(ticketId).length, payload: null, error: null, idempotencyKey,
  });
  writeAi(db);
}

/** PATCH /tickets/workspace/:wid/:id/ai/priority  { action, expectedVersion } */
export async function decideAi(input: { workspaceId: string; ticketId: string; decision: AiDecision; expectedVersion: number }): Promise<void> {
  await wait(400);
  const user = await requireStaff(input.workspaceId);
  requireAiOn(input.workspaceId);
  const { workspaceId, ticketId, decision } = input;
  const ticket = findTicket(workspaceId, ticketId);
  const aiDb = readAi();
  const job = [...aiDb.jobs].reverse().find((j) => j.ticketId === ticketId);
  if (!job) throw new ApiError("Ask for a suggestion first.", { status: 409, code: "NOT_REQUESTED" });
  const item = toItem(job);

  if (decision.action === "dismiss") {
    job.status = "DISMISSED";
    writeAi(aiDb);
    return;
  }
  if (item.state === "OUTDATED") {
    throw new ApiError("The customer wrote again. Ask for a new suggestion.", { status: 409, code: "OUTDATED" });
  }
  const payload = job.payload as AiPriorityPayload | null;
  if (!payload) throw new ApiError("There is nothing to accept yet.", { status: 409, code: "NOT_READY" });

  if (payload.priority === priorityOf(ticket)) {
    job.status = "ACCEPTED";
    writeAi(aiDb);
    return;
  }
  if (isManagerOf(workspaceId, user.id)) {
    // A Manager's own decision applies at once.
    await changeStaffTicket({ workspaceId, ticketId, expectedVersion: input.expectedVersion, change: { kind: "priority", priority: payload.priority } });
    const fresh = readAi();
    const j = [...fresh.jobs].reverse().find((x) => x.ticketId === ticketId);
    if (j) j.status = "ACCEPTED";
    writeAi(fresh);
    return;
  }
  if (!aiDb.requests.some((r) => r.ticketId === ticketId && r.status === "PENDING")) {
    const request: StoredPriorityRequest = {
      id: crypto.randomUUID(), workspaceId, ticketId, requestedPriority: payload.priority, fromPriority: priorityOf(ticket),
      reason: payload.reason, requestedBy: user.name, requestedAt: new Date().toISOString(), status: "PENDING",
    };
    aiDb.requests.push(request);
    writeAi(aiDb);
    notify({
      workspaceId, ticketId, audience: "staff",
      userIds: getStaffMembers(workspaceId).filter((m) => m.roles.includes("MANAGER")).map((m) => m.id),
      exceptUserId: user.id, kind: "TICKET_ASSIGNED", title: "Priority change needs your decision", body: `${ticket.ref}: ${ticket.subject}`,
    });
  }
}

// ---- Manager: priority approvals -------------------------------------------------------

async function requireManager(workspaceId: string) {
  const user = await requireUser();
  if (!isManagerOf(workspaceId, user.id)) {
    throw new ApiError("Forbidden. You don't have permission to access this resource.", { status: 403, code: "FORBIDDEN" });
  }
  return user;
}

/** GET /workspaces/:wid/priority-requests  (pending only) */
export async function listPriorityRequests(workspaceId: string): Promise<PriorityRequest[]> {
  await wait(350);
  await requireManager(workspaceId);
  const tickets = readDb().tickets;
  return readAi()
    .requests.filter((r) => r.workspaceId === workspaceId && r.status === "PENDING")
    .flatMap((r) => {
      const t = tickets.find((x) => x.id === r.ticketId);
      if (!t) return [];
      return [{
        id: r.id, ticketId: t.id, ticketRef: t.ref, subject: t.subject, currentPriority: priorityOf(t),
        requestedPriority: r.requestedPriority, reason: r.reason, requestedBy: r.requestedBy, requestedAt: r.requestedAt,
        original: minutesFor(workspaceId, priorityOf(t)), requested: minutesFor(workspaceId, r.requestedPriority),
      }];
    })
    .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt));
}

/** POST /workspaces/:wid/priority-requests/:id/decision { decision: "confirm" | "reject" } */
export async function decidePriorityRequest(workspaceId: string, id: string, decision: "confirm" | "reject"): Promise<void> {
  await wait(450);
  await requireManager(workspaceId);
  const db = readAi();
  const request = db.requests.find((r) => r.id === id && r.workspaceId === workspaceId);
  if (!request || request.status !== "PENDING") throw new ApiError("This request was already decided.", { status: 409, code: "ALREADY_DECIDED" });
  if (decision === "confirm") {
    const ticket = findTicket(workspaceId, request.ticketId);
    await changeStaffTicket({ workspaceId, ticketId: ticket.id, expectedVersion: ticket.version, change: { kind: "priority", priority: request.requestedPriority } });
    const fresh = readAi();
    const r = fresh.requests.find((x) => x.id === id);
    if (r) r.status = "CONFIRMED";
    writeAi(fresh);
    return;
  }
  // A rejected change leaves the priority and the deadlines as they were, and sends no alert.
  request.status = "REJECTED";
  writeAi(db);
}
