"use client";

import Link from "next/link";
import { Building2, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useMyWorkspaces } from "@/hooks/use-workspaces";
import { useRequireUser } from "@/hooks/use-require-user";
import type { WorkspaceRole } from "@/types/workspace";

const roleLabel: Record<WorkspaceRole, string> = {
  CUSTOMER: "Customer",
  AGENT: "Agent",
  MANAGER: "Manager",
};

/** "My businesses": every business I belong to, with my role in each. */
export function MyBusinesses() {
  const { user, isPending: checking } = useRequireUser();
  const mine = useMyWorkspaces(!!user);

  if (checking || !user || mine.isPending) {
    return <div className="h-32 animate-pulse rounded-xl bg-secondary" aria-label="Loading" />;
  }
  if (mine.isError) {
    return (
      <p role="alert" className="text-destructive">
        Could not load your businesses. {mine.error.message}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[30px] font-bold leading-tight">My businesses</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">
            Businesses you manage, work for, or have asked for help.
          </p>
        </div>
        <Button asChild>
          <Link href="/create-business">
            <Plus className="size-4" aria-hidden="true" /> Create your business
          </Link>
        </Button>
      </div>

      {mine.data.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3 p-6">
            <span className="flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <Building2 className="size-5" aria-hidden="true" />
            </span>
            <h2 className="text-xl font-bold">You are not part of a business yet</h2>
            <p className="max-w-xl text-[15px] leading-relaxed text-muted-foreground">
              Need help from a business? Open the link they gave you, like{" "}
              <code>/b/northwind</code>. Want to run your own helpdesk? Create your business.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {mine.data.map(({ workspace, roles }) => (
            <li key={workspace.id}>
              <Card className="h-full">
                <CardContent className="flex h-full flex-col gap-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-bold">{workspace.name}</h2>
                    {workspace.status === "SUSPENDED" && <Badge variant="danger">Paused</Badge>}
                    {workspace.status === "PENDING_PAYMENT" && <Badge variant="warning">Waiting for payment</Badge>}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {roles.map((role) => (
                      <Badge key={role} variant={role === "MANAGER" ? "default" : "neutral"}>
                        {roleLabel[role]}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground">/b/{workspace.slug}</p>
                  <Button asChild variant="outline" className="mt-auto self-start">
                    <Link href={`/b/${workspace.slug}`}>Open</Link>
                  </Button>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
