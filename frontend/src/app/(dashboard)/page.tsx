"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useCurrentUser } from "@/hooks/use-auth";

export default function DashboardPage() {
  const router = useRouter();
  const { data: user, isPending } = useCurrentUser();

  useEffect(() => {
    if (!isPending && !user) router.replace("/sign-in");
  }, [isPending, user, router]);

  if (isPending || !user) return <p className="p-10 text-center">Loading…</p>;

  return (
    <main className="mx-auto max-w-7xl px-6 py-10 lg:px-12">
      <h1 className="font-heading text-2xl font-bold">Welcome, {user.name}</h1>
      <p className="mt-2 text-muted-foreground">Your tickets will show here.</p>
    </main>
  );
}