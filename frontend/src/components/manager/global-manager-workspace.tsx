"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import { useManagedWorkspaces } from "@/hooks/use-manager-settings";
import { useRequireUser } from "@/hooks/use-require-user";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import type { ManagedWorkspace } from "@/lib/manager-settings-api";

type ManagerWorkspaceContextValue = {
  workspaces: ManagedWorkspace[];
  workspace: ManagedWorkspace | null;
  selectWorkspace: (workspaceId: string) => void;
  isPending: boolean;
  error: Error | null;
};

const ManagerWorkspaceContext = createContext<ManagerWorkspaceContextValue | null>(null);

export function GlobalManagerWorkspaceProvider({ children }: { children: ReactNode }) {
  const { user, isPending: isUserPending } = useRequireUser();
  const canManage = ["MANAGER", "WORKSPACE_ADMIN", "ADMIN"].includes(user?.role ?? "");
  const query = useManagedWorkspaces(!isUserPending && canManage);
  const [selectedId, setSelectedId] = useState("");
  const workspaces = query.data ?? [];
  const workspace = workspaces.find((item) => item.id === selectedId) ?? workspaces[0] ?? null;

  return (
    <ManagerWorkspaceContext.Provider
      value={{
        workspaces,
        workspace,
        selectWorkspace: setSelectedId,
        isPending: isUserPending || (canManage && query.isPending),
        error: query.error ?? null,
      }}
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <p className="text-sm font-semibold text-slate-900">Manager workspace</p>
          <p className="mt-1 text-xs text-slate-500">Choose which workspace to manage.</p>
        </div>
        {workspaces.length > 0 && (
          <div className="w-full space-y-1.5 sm:w-72">
            <Label htmlFor="manager-workspace">Workspace</Label>
            <Select
              id="manager-workspace"
              value={workspace?.id ?? ""}
              onChange={(event) => setSelectedId(event.target.value)}
            >
              {workspaces.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </Select>
          </div>
        )}
        {!isUserPending && !canManage && (
          <p role="alert" className="text-sm text-destructive">Manager access is required.</p>
        )}
        {query.isError && (
          <p role="alert" className="w-full text-sm text-destructive">
            Could not load workspaces. {query.error.message}
          </p>
        )}
        {!isUserPending && canManage && !query.isPending && !query.isError && workspaces.length === 0 && (
          <p role="status" className="text-sm text-slate-600">No managed workspaces are available.</p>
        )}
      </div>
      {children}
    </ManagerWorkspaceContext.Provider>
  );
}

export function useGlobalManagerWorkspace() {
  const context = useContext(ManagerWorkspaceContext);
  if (!context) {
    throw new Error("useGlobalManagerWorkspace must be used inside GlobalManagerWorkspaceProvider.");
  }
  return context;
}

export function WithGlobalManagerWorkspace({
  children,
}: {
  children: (workspace: ManagedWorkspace) => ReactNode;
}) {
  const { isPending, error, workspace } = useGlobalManagerWorkspace();
  if (isPending) {
    return <div className="h-40 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading workspace" />;
  }
  if (error) {
    return <p role="alert" className="text-sm text-destructive">Could not load workspace data. {error.message}</p>;
  }
  if (!workspace) {
    return <p role="status" className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">Select a managed workspace to view its data.</p>;
  }
  return children(workspace);
}

export function ManagerUnavailable({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-6">
      <h1 className="text-xl font-bold text-slate-950">{title}</h1>
      <p className="text-sm leading-6 text-slate-600">{description}</p>
    </section>
  );
}
