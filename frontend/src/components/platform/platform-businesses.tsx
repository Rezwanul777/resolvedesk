"use client";

import { useState } from "react";
import { Loader2, Plus, ShieldAlert } from "lucide-react";

import { PlatformNav } from "@/components/platform/platform-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CreateBusinessForm } from "@/components/workspace/create-business-form";
import { useAdminWorkspaces, useSetWorkspaceStatus } from "@/hooks/use-workspaces";
import { useRequireUser } from "@/hooks/use-require-user";

/** Super admin: every business on ResolveDesk. Create, pause and resume. */
export function PlatformBusinesses() {
  const { isPending: checking, allowed } = useRequireUser("ADMIN");
  const list = useAdminWorkspaces(allowed);
  const setStatus = useSetWorkspaceStatus();
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (checking) {
    return <div className="h-32 animate-pulse rounded-xl bg-secondary" aria-label="Loading" />;
  }
  if (!allowed) {
    return (
      <Card>
        <CardContent className="flex items-start gap-3 p-6" role="alert">
          <ShieldAlert className="mt-0.5 size-5 text-destructive" aria-hidden="true" />
          <div>
            <h1 className="text-xl font-bold">Platform admins only</h1>
            <p className="mt-1 text-[15px] text-muted-foreground">
              Your account does not have access to this page.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PlatformNav />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[30px] font-bold leading-tight">Businesses</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">
            Every business on ResolveDesk. You see business details only, not customer tickets.
          </p>
        </div>
        {!creating && (
          <Button onClick={() => setCreating(true)}>
            <Plus className="size-4" aria-hidden="true" /> Create business
          </Button>
        )}
      </div>

      {notice && (
        <p role="status" className="rounded-md border border-teal-200 bg-accent p-3 text-sm text-accent-foreground">
          {notice}
        </p>
      )}

      {creating && (
        <Card>
          <CardContent className="p-6">
            <h2 className="mb-4 text-xl font-bold">New business</h2>
            <CreateBusinessForm
              mode="admin"
              onCancel={() => setCreating(false)}
              onCreated={(workspace) => {
                setCreating(false);
                setNotice(`Created ${workspace.name}. The manager has been added or invited.`);
              }}
            />
          </CardContent>
        </Card>
      )}

      {list.isPending ? (
        <div className="h-32 animate-pulse rounded-xl bg-secondary" aria-label="Loading" />
      ) : list.isError ? (
        <p role="alert" className="text-destructive">
          Could not load businesses. {list.error.message}
        </p>
      ) : (
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full min-w-160 text-left text-[15px]">
              <thead className="border-b bg-secondary text-sm text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Business</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Manager</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Created</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {list.data.map((w) => {
                  const suspended = w.status === "SUSPENDED";
                  const unpaid = w.status === "PENDING_PAYMENT";
                  const busy = setStatus.isPending && setStatus.variables?.id === w.id;
                  return (
                    <tr key={w.id} className="border-b last:border-0">
                      <td className="px-4 py-3">
                        <div className="font-semibold">{w.name}</div>
                        <div className="text-sm text-muted-foreground">/b/{w.slug}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div>{w.managerName ?? (w.managerEmail ? "Invited" : "None")}</div>
                        <div className="text-sm text-muted-foreground">{w.managerEmail}</div>
                        {w.managerPending && <Badge variant="warning">Invitation pending</Badge>}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {new Date(w.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={suspended ? "danger" : unpaid ? "warning" : "default"}>
                          {suspended ? "Paused" : unpaid ? "Waiting for payment" : "Active"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy || unpaid}
                          onClick={() =>
                            setStatus.mutate({ id: w.id, status: suspended ? "ACTIVE" : "SUSPENDED" })
                          }
                        >
                          {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                          {suspended ? "Resume" : "Pause"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
      {setStatus.isError && (
        <p role="alert" className="text-sm text-destructive">
          Could not change the status. {setStatus.error.message}
        </p>
      )}
    </div>
  );
}
