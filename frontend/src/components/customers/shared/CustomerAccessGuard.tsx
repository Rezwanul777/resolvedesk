"use client";

import type { ReactNode } from "react";

import { useRequireUser } from "@/hooks/use-require-user";

export default function CustomerAccessGuard({ children }: { children: ReactNode }) {
  const { user, isPending, allowed } = useRequireUser("CUSTOMER");

  if (isPending) {
    return <div className="min-h-40 animate-pulse rounded-2xl bg-slate-100" aria-label="Checking customer account" />;
  }
  if (!user) {
    return <p role="status">Redirecting to sign in…</p>;
  }
  if (!allowed) {
    return <p role="alert" className="text-sm text-destructive">This area is for customer accounts.</p>;
  }
  return children;
}
