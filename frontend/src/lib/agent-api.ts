import { request, requestPage } from "@/lib/api-client";
import { USE_MOCK_API } from "@/lib/auth-api";
import { uploadFiles } from "@/lib/uploads-api";
import * as mock from "@/lib/agent-mock";
import type {
  ChangeTicketInput,
  SavedReply,
  StaffListQuery,
  StaffMember,
  StaffMessage,
  StaffReplyInput,
  StaffTicketDetail,
  StaffTicketSummary,
} from "@/types/agent";
import * as mock_ai from "@/lib/ai-mock";
import type { AiDecision, AiOverview, PriorityRequest } from "@/types/ai";
import type { Paged } from "@/types/ticket";

/**
 * Ticket routes for the support team (agents and managers), relative to /api/v1.
 *
 * What the backend has today (ticket.route.ts):
 *   GET   /tickets/workspace/:workspaceId             ?page&limit&status&search
 *   GET   /tickets/workspace/:workspaceId/:ticketId
 *   PATCH /tickets/workspace/:workspaceId/:ticketId/status
 * ASSUMED (see docs/backend-contract.md):
 *   GET   /tickets/workspace/:wid                     also takes ?assignee=me|unassigned and ?priority=
 *                                                     and, for staff, returns every ticket with requester,
 *                                                     assignee and priority
 *   GET   /tickets/workspace/:wid/:id                 for staff includes internal notes and activity
 *   POST  /tickets/workspace/:wid/:id/messages        { body, visibility, clientMessageId, expectedVersion, setStatus? }
 *   PATCH /tickets/workspace/:wid/:id/status          { status, expectedVersion }
 *   PATCH /tickets/workspace/:wid/:id/priority        { priority, expectedVersion }
 *   PATCH /tickets/workspace/:wid/:id/assignee        { assigneeId | null, expectedVersion }
 *   GET   /workspaces/:wid/staff                      people a ticket can be assigned to
 *   GET   /workspaces/:wid/saved-replies
 * A stale `expectedVersion` must answer 409 with code VERSION_CONFLICT.
 * Edit the paths and shapes here when the backend differs; no screen needs to change.
 */
const base = (workspaceId: string) => `/tickets/workspace/${encodeURIComponent(workspaceId)}`;

export async function listStaffTickets(
  workspaceId: string,
  query: StaffListQuery,
): Promise<Paged<StaffTicketSummary>> {
  if (USE_MOCK_API) return mock.listStaffTickets(workspaceId, query);
  return requestPage<StaffTicketSummary>(base(workspaceId), {
    query: {
      page: query.page,
      limit: query.limit,
      status: query.status,
      priority: query.priority,
      categoryId: query.categoryId,
      assigneeId: query.assigneeId,
      search: query.search,
      assignee: query.view === "all" ? undefined : query.view === "mine" ? "me" : "unassigned",
    },
  });
}

export async function getStaffTicket(workspaceId: string, ticketId: string): Promise<StaffTicketDetail> {
  if (USE_MOCK_API) return mock.getStaffTicket(workspaceId, ticketId);
  return request<StaffTicketDetail>(`${base(workspaceId)}/${encodeURIComponent(ticketId)}`);
}

export async function sendStaffMessage(input: StaffReplyInput): Promise<StaffMessage> {
  if (USE_MOCK_API) return mock.sendStaffMessage(input);
  const { workspaceId, ticketId, files, ...body } = input;
  const attachmentIds = await uploadFiles(workspaceId, files);
  return request<StaffMessage>(`${base(workspaceId)}/${encodeURIComponent(ticketId)}/messages`, {
    method: "POST",
    body: { ...body, attachmentIds },
  });
}

export async function changeStaffTicket(input: ChangeTicketInput): Promise<StaffTicketSummary> {
  if (USE_MOCK_API) return mock.changeStaffTicket(input);
  const { workspaceId, ticketId, expectedVersion, change } = input;
  const url = `${base(workspaceId)}/${encodeURIComponent(ticketId)}`;
  if (change.kind === "status") {
    return request(`${url}/status`, { method: "PATCH", body: { status: change.status, expectedVersion } });
  }
  if (change.kind === "priority") {
    return request(`${url}/priority`, { method: "PATCH", body: { priority: change.priority, expectedVersion } });
  }
  return request(`${url}/assignee`, { method: "PATCH", body: { assigneeId: change.assigneeId, expectedVersion } });
}

export async function getStaff(workspaceId: string): Promise<StaffMember[]> {
  if (USE_MOCK_API) return mock.getStaff(workspaceId);
  return request<StaffMember[]>(`/workspaces/${encodeURIComponent(workspaceId)}/staff`);
}

/**
 * Saved replies (ASSUMED). GET returns shared replies (scope SHARED, read-only for agents) and the caller's own (PERSONAL).
 *   POST   /workspaces/:wid/saved-replies/mine       { title, body }
 *   PATCH  /workspaces/:wid/saved-replies/mine/:id   { title, body }   403 for shared or someone else's
 *   DELETE /workspaces/:wid/saved-replies/mine/:id
 */
export async function saveMySavedReply(workspaceId: string, input: { id?: string; title: string; body: string }): Promise<void> {
  if (USE_MOCK_API) return mock.saveMySavedReply(workspaceId, input);
  const base = `/workspaces/${encodeURIComponent(workspaceId)}/saved-replies/mine`;
  const { id, ...body } = input;
  await request(id ? `${base}/${encodeURIComponent(id)}` : base, { method: id ? "PATCH" : "POST", body });
}

export async function deleteMySavedReply(workspaceId: string, id: string): Promise<void> {
  if (USE_MOCK_API) return mock.deleteMySavedReply(workspaceId, id);
  await request(`/workspaces/${encodeURIComponent(workspaceId)}/saved-replies/mine/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function getSavedReplies(workspaceId: string): Promise<SavedReply[]> {
  if (USE_MOCK_API) return mock.getSavedReplies(workspaceId);
  return request<SavedReply[]>(`/workspaces/${encodeURIComponent(workspaceId)}/saved-replies`);
}

/**
 * AI priority prediction (ASSUMED, staff only; 409 AI_DISABLED when the Manager switched AI off). The AI key
 * stays on the backend and the prompt holds only this ticket's text. It never changes a ticket by itself.
 *   GET   /tickets/workspace/:wid/:id/ai/priority  -> { item: { state, generatedAt, payload, error } | null, ticketVersion }
 *   POST  /tickets/workspace/:wid/:id/ai/priority  Idempotency-Key header -> 202; poll the GET above
 *   PATCH /tickets/workspace/:wid/:id/ai/priority  { action: accept | dismiss | request_change, expectedVersion }
 */
export function getAi(workspaceId: string, ticketId: string): Promise<AiOverview> {
  if (USE_MOCK_API) return mock_ai.getAi(workspaceId, ticketId);
  return request<AiOverview>(`${base(workspaceId)}/${encodeURIComponent(ticketId)}/ai/priority`);
}

export async function requestAi(workspaceId: string, ticketId: string, idempotencyKey: string): Promise<void> {
  if (USE_MOCK_API) return mock_ai.requestAi(workspaceId, ticketId, idempotencyKey);
  await request(`${base(workspaceId)}/${encodeURIComponent(ticketId)}/ai/priority`, { method: "POST", headers: { "Idempotency-Key": idempotencyKey } });
}

export async function decideAi(input: { workspaceId: string; ticketId: string; decision: AiDecision; expectedVersion: number }): Promise<void> {
  if (USE_MOCK_API) return mock_ai.decideAi(input);
  await request(`${base(input.workspaceId)}/${encodeURIComponent(input.ticketId)}/ai/priority`, {
    method: "PATCH",
    body: { ...input.decision, expectedVersion: input.expectedVersion },
  });
}

/**
 * ASSUMED (Manager only):
 *   GET  /workspaces/:wid/priority-requests              -> pending requests (see PriorityRequest)
 *   POST /workspaces/:wid/priority-requests/:id/decision { decision: "confirm" | "reject" }
 * Rejecting leaves the priority and deadlines unchanged and sends no alert.
 */
export function listPriorityRequests(workspaceId: string): Promise<PriorityRequest[]> {
  if (USE_MOCK_API) return mock_ai.listPriorityRequests(workspaceId);
  return request<PriorityRequest[]>(`/workspaces/${encodeURIComponent(workspaceId)}/priority-requests`);
}

export async function decidePriorityRequest(workspaceId: string, id: string, decision: "confirm" | "reject"): Promise<void> {
  if (USE_MOCK_API) return mock_ai.decidePriorityRequest(workspaceId, id, decision);
  await request(`/workspaces/${encodeURIComponent(workspaceId)}/priority-requests/${encodeURIComponent(id)}/decision`, { method: "POST", body: { decision } });
}
