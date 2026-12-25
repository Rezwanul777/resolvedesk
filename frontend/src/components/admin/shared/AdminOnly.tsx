"use client";

import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { useRequireUser } from "@/hooks/use-require-user";

export default function AdminOnly({ children }: { children: ReactNode }) {
  const { isPending, allowed } = useRequireUser("ADMIN");

  if (isPending) {
    return <div className="h-32 animate-pulse rounded-xl bg-slate-100" aria-label="Loading account" />;
  }

  if (!allowed) {
    return (
      <Card>
        <CardContent className="p-6" role="alert">
          <h1 className="text-xl font-bold">Platform admins only</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your account does not have access to this page.
          </p>
        </CardContent>
      </Card>
    );
  }

  return children;
}
