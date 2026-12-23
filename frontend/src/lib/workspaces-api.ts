import { request } from "@/lib/api-client";
import { USE_MOCK_API } from "@/lib/auth-api";
import * as mock from "@/lib/workspaces-mock";
import type {
  AdminCreateWorkspaceInput,
  AdminWorkspace,
  CreateWorkspaceInput,
  Membership,
  PublicWorkspace,
  Workspace,
  WorkspaceStatus,
} from "@/types/workspace";

/**
 * Business (workspace) routes, relative to /api/v1.
 *
 * ASSUMED CONTRACT. The backend does not have these routes yet. Edit the paths
 * and shapes in THIS file when it does; no screen needs to change.
 * See docs/backend-contract.md for the full description.
 *
 *   GET   /workspaces/mine                  -> { data: Membership[] }
 *   GET   /workspaces/slug-available?slug=  -> { data: { available: boolean } }
 *   POST  /workspaces                       -> { data: Workspace }   caller becomes MANAGER
 *   GET   /public/workspaces/:slug          -> { data: PublicWorkspace }  404 if not public
 *   GET   /admin/workspaces                 -> { data: AdminWorkspace[] }  ADMIN only
 *   POST  /admin/workspaces                 -> { data: Workspace }         ADMIN only
 *   PATCH /admin/workspaces/:id/status      -> { data: Workspace }         ADMIN only
 */
export async function getMyWorkspaces(): Promise<Membership[]> {
  if (USE_MOCK_API) return mock.getMyWorkspaces();
  return request<Membership[]>("/workspaces/mine");
}

export async function isSlugAvailable(slug: string): Promise<boolean> {
  if (USE_MOCK_API) return mock.isSlugAvailable(slug);
  const res = await request<{ available: boolean }>("/workspaces/slug-available", {
    query: { slug },
  });
  return res.available;
}

export async function createWorkspace(input: CreateWorkspaceInput): Promise<Workspace> {
  if (USE_MOCK_API) return mock.createWorkspace(input);
  return request<Workspace>("/workspaces", { method: "POST", body: input });
}

export async function getPublicWorkspace(slug: string): Promise<PublicWorkspace> {
  if (USE_MOCK_API) return mock.getPublicWorkspace(slug);
  return request<PublicWorkspace>(`/public/workspaces/${encodeURIComponent(slug)}`);
}

export async function getAdminWorkspaces(): Promise<AdminWorkspace[]> {
  if (USE_MOCK_API) return mock.getAdminWorkspaces();
  return request<AdminWorkspace[]>("/admin/workspaces");
}

export async function adminCreateWorkspace(input: AdminCreateWorkspaceInput): Promise<Workspace> {
  if (USE_MOCK_API) return mock.adminCreateWorkspace(input);
  return request<Workspace>("/admin/workspaces", { method: "POST", body: input });
}

export async function setWorkspaceStatus(id: string, status: WorkspaceStatus): Promise<Workspace> {
  if (USE_MOCK_API) return mock.setWorkspaceStatus(id, status);
  return request<Workspace>(`/admin/workspaces/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: { status },
  });
}