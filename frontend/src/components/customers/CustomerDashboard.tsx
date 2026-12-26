"use client";

import Link from "next/link";

import { useCurrentUser } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function CustomerDashboard() {
  const { data: user } = useCurrentUser();

  if (!user) return null;

  return (
    <div className="space-y-6">
      <header className="rounded-2xl bg-blue-950 p-6 text-white md:p-8">
        <p className="text-sm font-semibold text-blue-200">Customer dashboard</p>
        <h1 className="mt-2 text-2xl font-bold md:text-3xl">Welcome back, {user.name}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100">
          You are signed in as {user.email}. Your account data is loaded from the backend.
        </p>
        <Button asChild className="mt-5 bg-white font-bold text-blue-950 hover:bg-blue-50">
          <Link href="/customer/profile">View profile</Link>
        </Button>
      </header>

      <Card>
        <CardHeader><CardTitle>Support workspace access is not available yet</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm leading-6 text-slate-600">
          <p>
            The backend has ticket and article APIs, but it does not expose a customer workspace-membership list.
            Those APIs require a workspace ID, so this dashboard cannot safely load your tickets or help articles yet.
          </p>
          <p>
            Ticket history, ticket creation, workspace help articles, notifications, and customer preferences are not shown until that backend access is available.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
