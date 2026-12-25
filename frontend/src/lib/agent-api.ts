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
import type { AiSuggestion } from "@/types/ai";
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

export async function getSavedReplies(workspaceId: string): Promise<SavedReply[]> {
  if (USE_MOCK_API) return mock.getSavedReplies(workspaceId);
  return request<SavedReply[]>(`/workspaces/${encodeURIComponent(workspaceId)}/saved-replies`);
}

/**
 * ASSUMED: POST /tickets/workspace/:wid/:id/ai-suggestion (no body). Staff only; 409 AI_DISABLED when the
 * Manager switched AI off. The backend calls the AI provider: the key never reaches the browser, and
 * the prompt must contain only this ticket's messages (never another customer's or business's).
 * Returns { summary, suggestedReply, suggestedPriority, priorityReason, relatedArticles[{id,title}], generatedAt }.
 * It changes nothing and sends nothing.
 */
export function getAiSuggestion(workspaceId: string, ticketId: string): Promise<AiSuggestion> {
  if (USE_MOCK_API) return mock.getAiSuggestion(workspaceId, ticketId);
  return request<AiSuggestion>(`${base(workspaceId)}/${encodeURIComponent(ticketId)}/ai-suggestion`, { method: "POST" });
}