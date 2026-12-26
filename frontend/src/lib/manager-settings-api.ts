import { request } from "@/lib/api-client";

export type ManagedWorkspace = {
  id: string;
  name: string;
  slug: string;
};

export type ManagerWorkspaceSettings = ManagedWorkspace & {
  supportEmail: string | null;
  website: string | null;
  emailAlerts: boolean;
  slaAlerts: boolean;
  ticketAlerts: boolean;
};

export type UpdateManagerWorkspaceSettings = Omit<ManagerWorkspaceSettings, "id" | "slug">;

export function listManagedWorkspaces() {
  return request<ManagedWorkspace[]>("/workspaces/managed");
}

export function getManagerWorkspaceSettings(workspaceId: string) {
  return request<ManagerWorkspaceSettings>(
    `/workspaces/${encodeURIComponent(workspaceId)}/manager-settings`,
  );
}

export function updateManagerWorkspaceSettings(
  workspaceId: string,
  input: UpdateManagerWorkspaceSettings,
) {
  return request<ManagerWorkspaceSettings>(
    `/workspaces/${encodeURIComponent(workspaceId)}/manager-settings`,
    { method: "PATCH", body: input },
  );
}
