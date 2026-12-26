import { request, requestPage } from "@/lib/api-client";
import type { TicketStatus } from "@/types/ticket";

export type ManagerTicket = {
  id: string;
  ref: string;
  subject: string;
  status: TicketStatus;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  createdAt: string;
  lastActivityAt: string;
  category: { id: string; name: string } | null;
  team: { id: string; name: string } | null;
};

export type ManagerTicketDetail = ManagerTicket & {
  requester: { id: string; user: { id: string; name: string; email: string } };
  owner: { member: { id: string; user: { id: string; name: string; email: string } } } | null;
  messages: {
    id: string;
    body: string;
    createdAt: string;
    visibility: "PUBLIC" | "INTERNAL";
    isInitial: boolean;
    attachments: { id: string; fileName: string; contentType: string; byteSize: number }[];
  }[];
  activities: {
    id: string;
    action: string;
    createdAt: string;
    oldValue: unknown;
    newValue: unknown;
  }[];
};

export type ManagerArticle = {
  id: string;
  workspaceId: string;
  category: { id: string; name: string } | null;
  publicationState: "DRAFT" | "PUBLISHED" | "WITHDRAWN";
  publishedVersionId: string | null;
  currentVersion: { id: string; versionNumber: number; title: string; body: string } | null;
  updatedAt: string;
};

export type ManagerArticlePage = {
  items: ManagerArticle[];
  nextCursor: string | null;
};

const ticketPath = (workspaceId: string) => `/tickets/workspace/${encodeURIComponent(workspaceId)}`;

export function listManagerTickets(
  workspaceId: string,
  query: { page: number; limit: number; status?: TicketStatus; search?: string },
) {
  return requestPage<ManagerTicket>(ticketPath(workspaceId), { query });
}

export function getManagerTicket(workspaceId: string, ticketId: string) {
  return request<ManagerTicketDetail>(
    `${ticketPath(workspaceId)}/${encodeURIComponent(ticketId)}`,
  );
}

export function updateManagerTicketStatus(
  workspaceId: string,
  ticketId: string,
  status: TicketStatus,
) {
  return request<ManagerTicket>(
    `${ticketPath(workspaceId)}/${encodeURIComponent(ticketId)}/status`,
    { method: "PATCH", body: { status } },
  );
}

export function listManagerArticles(
  workspaceId: string,
  cursor?: string,
): Promise<ManagerArticlePage> {
  return request<ManagerArticlePage>("/articles", {
    query: { workspaceId, limit: 50, cursor },
  });
}
