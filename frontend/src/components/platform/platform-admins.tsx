"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, ShieldAlert } from "lucide-react";

import { PlatformNav } from "@/components/platform/platform-nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRequireUser } from "@/hooks/use-require-user";
import { ApiError } from "@/lib/api-client";
import { addPlatformAdmin, listPlatformAdmins, removePlatformAdmin } from "@/lib/platform-api";

/** /platform/admins  (super admin) */
export function PlatformAdmins() {
  const { user, isPending: checking, allowed } = useRequireUser("ADMIN");
  const queryClient = useQueryClient();
  const admins = useQuery({ queryKey: ["platform", "admins"], queryFn: listPlatformAdmins, enabled: allowed });
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["platform"] });
    queryClient.invalidateQueries({ queryKey: ["auth"] });
  };
  const add = useMutation({ mutationFn: addPlatformAdmin, onSuccess: refresh });
  const remove = useMutation({ mutationFn: removePlatformAdmin, onSuccess: refresh });
  const [email, setEmail] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const emailError = add.error instanceof ApiError ? (add.error.fields?.email ?? add.error.message) : null;

  if (checking) return <div className="h-32 animate-pulse rounded-xl bg-secondary" aria-label="Loading" />;
  if (!allowed) {
    return (
      <Card>
        <CardContent className="flex items-start gap-3 p-6" role="alert">
          <ShieldAlert className="mt-0.5 size-5 text-destructive" aria-hidden="true" />
          <div>
            <h1 className="text-xl font-bold">Platform admins only</h1>
            <p className="mt-1 text-[15px] text-muted-foreground">Your account does not have access to this page.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div>
      <PlatformNav />
      <h1 className="text-[30px] font-bold leading-tight">Platform admins</h1>
      <p className="mb-6 mt-1 text-[15px] text-muted-foreground">The ResolveDesk team. Admins manage businesses but never read customer tickets.</p>

      <div className="flex flex-col gap-6">
        <Card>
          <CardContent className="p-0">
            {admins.isPending ? (
              <div className="h-24 animate-pulse bg-background" aria-label="Loading" />
            ) : admins.isError ? (
              <p role="alert" className="p-5 text-destructive">{admins.error.message}</p>
            ) : (
              <ul className="divide-y">
                {admins.data.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                    <span>
                      <span className="font-semibold">{a.name}{a.id === user?.id ? " (you)" : ""}</span>
                      <span className="block text-sm text-muted-foreground">{a.email}</span>
                    </span>
                    {confirmId === a.id ? (
                      <span className="flex items-center gap-2">
                        <Button variant="destructive" size="sm" disabled={remove.isPending} onClick={() => remove.mutate(a.id, { onSettled: () => setConfirmId(null) })}>Yes, remove</Button>
                        <Button variant="ghost" size="sm" onClick={() => setConfirmId(null)}>Cancel</Button>
                      </span>
                    ) : (
                      <Button variant="outline" size="sm" onClick={() => setConfirmId(a.id)} aria-label={`Remove ${a.name}`}>Remove</Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {remove.isError && <p role="alert" className="px-5 pb-4 text-sm text-destructive">{remove.error.message}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <form
              className="flex flex-col gap-3"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                add.mutate(email, { onSuccess: () => setEmail("") });
              }}
            >
              <h2 className="text-lg font-bold">Add a platform admin</h2>
              <div className="flex flex-col gap-1.5 sm:max-w-sm">
                <Label htmlFor="admin-email">Email of an existing account</Label>
                <Input id="admin-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!emailError} />
                {emailError && <p role="alert" className="text-sm text-destructive">{emailError}</p>}
              </div>
              <div>
                <Button type="submit" disabled={add.isPending || !email.trim()}>
                  {add.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                  Add admin
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}