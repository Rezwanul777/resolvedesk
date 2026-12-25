import { request, requestPage } from "@/lib/api-client";
import { USE_MOCK_API } from "@/lib/auth-api";
import { uploadFiles } from "@/lib/uploads-api";
import * as mock from "@/lib/tickets-mock";
import type {
  Category,
  CreateTicketInput,
  Paged,
  RateTicketInput,
  SendMessageInput,
  TicketDetail,
  TicketListQuery,
  TicketMessage,
  TicketSummary,
} from "@/types/ticket";

/**
 * Ticket routes for customers, relative to /api/v1.
 *
 * What the backend has today (ticket.route.ts):
 *   POST  /tickets                                    body { workspaceId, subject, body, categoryId?, ... }
 *   GET   /tickets/workspace/:workspaceId             ?page&limit&status&search -> { data, meta }
 *   GET   /tickets/workspace/:workspaceId/:ticketId
 * ASSUMED (not built yet, see docs/backend-contract.md):
 *   GET   /workspaces/:workspaceId/categories         active categories, customer-safe
 *   POST  /tickets/workspace/:workspaceId/:ticketId/messages   { body, visibility, clientMessageId }
 *   POST  /tickets accepts an Idempotency-Key header and `requestedUrgency`
 *   Customer responses hide internal messages and activity, and each message has
 *   author: { name, isStaff }.
 * Edit the paths and shapes here when the backend differs; no screen needs to change.
 */
export async function getCategories(workspaceId: string): Promise<Category[]> {
  if (USE_MOCK_API) return mock.getCategories(workspaceId);
  return request<Category[]>(`/workspaces/${encodeURIComponent(workspaceId)}/categories`);
}

export async function createTicket(input: CreateTicketInput): Promise<TicketSummary> {
  if (USE_MOCK_API) return mock.createTicket(input);
  const { idempotencyKey, files, ...body } = input;
  const attachmentIds = await uploadFiles(input.workspaceId, files);
  return request<TicketSummary>("/tickets", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: { ...body, attachmentIds },
  });
}

export async function listTickets(
  workspaceId: string,
  query: TicketListQuery,
): Promise<Paged<TicketSummary>> {
  if (USE_MOCK_API) return mock.listTickets(workspaceId, query);
  return requestPage<TicketSummary>(`/tickets/workspace/${encodeURIComponent(workspaceId)}`, {
    query: { page: query.page, limit: query.limit, status: query.status, search: query.search },
  });
}

export async function getTicket(workspaceId: string, ticketId: string): Promise<TicketDetail> {
  if (USE_MOCK_API) return mock.getTicket(workspaceId, ticketId);
  return request<TicketDetail>(
    `/tickets/workspace/${encodeURIComponent(workspaceId)}/${encodeURIComponent(ticketId)}`,
  );
}

export async function sendMessage(input: SendMessageInput): Promise<TicketMessage> {
  if (USE_MOCK_API) return mock.sendMessage(input);
  const attachmentIds = await uploadFiles(input.workspaceId, input.files);
  return request<TicketMessage>(
    `/tickets/workspace/${encodeURIComponent(input.workspaceId)}/${encodeURIComponent(input.ticketId)}/messages`,
    {
      method: "POST",
      body: { body: input.body, visibility: "PUBLIC", clientMessageId: input.clientMessageId, attachmentIds },
    },
  );
}

/** ASSUMED: POST /tickets/workspace/:wid/:id/rating { stars, comment }. Allowed once, after Resolved or Closed. */
export async function rateTicket(input: RateTicketInput): Promise<void> {
  if (USE_MOCK_API) return mock.rateTicket(input);
  await request(
    `/tickets/workspace/${encodeURIComponent(input.workspaceId)}/${encodeURIComponent(input.ticketId)}/rating`,
    { method: "POST", body: { stars: input.stars, comment: input.comment } },
  );
}