"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ShieldAlert } from "lucide-react";

import { PlatformNav } from "@/components/platform/platform-nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useRequireUser } from "@/hooks/use-require-user";
import { listAudit } from "@/lib/platform-api";
import type { AuditAction } from "@/lib/audit-store";

const TEXT: Record<AuditAction, string> = {
  BUSINESS_CREATED: "created the business",
  BUSINESS_PAUSED: "paused the business",
  BUSINESS_RESUMED: "resumed the business",
  BUSINESS_PAID: "received the setup fee for the business",
  ADMIN_ADDED: "added a platform admin:",
  ADMIN_REMOVED: "removed a platform admin:",
};

/** /platform/audit  (read-only) */
export function PlatformAudit() {
  const { isPending: checking, allowed } = useRequireUser("ADMIN");
  const [page, setPage] = useState(1);
  const list = useQuery({ queryKey: ["platform", "audit", page], queryFn: () => listAudit(page), enabled: allowed, placeholderData: (p) => p });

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
      <h1 className="text-[30px] font-bold leading-tight">Audit log</h1>
      <p className="mb-6 mt-1 text-[15px] text-muted-foreground">Who did what on the platform, newest first. It cannot be edited.</p>
      {list.isPending ? (
        <div className="h-40 animate-pulse rounded-xl bg-background" aria-label="Loading" />
      ) : list.isError ? (
        <p role="alert" className="text-destructive">{list.error.message}</p>
      ) : list.data.data.length === 0 ? (
        <Card><CardContent className="p-6 text-[15px] text-muted-foreground" role="status">Nothing has happened yet. Creating or pausing a business will show here.</CardContent></Card>
      ) : (
        <>
          <Card>
            <CardContent className="p-0">
              <ul className="divide-y">
                {list.data.data.map((e) => (
                  <li key={e.id} className="px-5 py-3.5 text-[15px]">
                    <strong>{e.actorName}</strong> {TEXT[e.action]} <strong>{e.target}</strong>
                    <span className="block text-sm text-muted-foreground">{new Date(e.createdAt).toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
          <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3">
            <span className="text-sm text-muted-foreground">Page {list.data.meta.page} of {list.data.meta.totalPages}</span>
            <div className="flex gap-2">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
              <Button variant="outline" disabled={page >= list.data.meta.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
