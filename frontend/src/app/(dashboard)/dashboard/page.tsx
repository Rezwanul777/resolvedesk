"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useRequireUser } from "@/hooks/use-require-user";

const dashboardForRole = {
  ADMIN: "/Admin",
  MANAGER: "/Manager",
  WORKSPACE_ADMIN: "/Manager",
  CUSTOMER: "/customer",
  AGENT: "/businesses",
} as const;

export default function DashboardPage() {
  const router = useRouter();
  const { user, isPending } = useRequireUser();

  useEffect(() => {
    if (user) router.replace(dashboardForRole[user.role]);
  }, [router, user]);

  return (
    <div
      className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-sm text-slate-600"
      role="status"
      aria-live="polite"
    >
      {isPending ? "Loading your account…" : "Opening your dashboard…"}
    </div>
  );
}
