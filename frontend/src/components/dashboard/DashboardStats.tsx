
"use client";

import { Headset, UserRound, Users, UserPlus } from "lucide-react";

import { useAdminDashboardStats } from "@/hooks/use-admin";
import StatCard from "../admin/shared/StatCard";

export default function DashboardStats() {
  const stats = useAdminDashboardStats();

  if (stats.isPending) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Loading admin statistics">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-36 animate-pulse rounded-xl bg-slate-100" />
        ))}
      </div>
    );
  }

  if (stats.isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Could not load admin statistics. {stats.error.message}
      </p>
    );
  }

  const cards = [
    { title: "Total Users", value: stats.data.users.total, icon: Users },
    { title: "Customers", value: stats.data.users.customers, icon: UserRound },
    { title: "Agents", value: stats.data.users.agents, icon: Headset },
    { title: "Managers", value: stats.data.users.managers, icon: UserPlus },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((stat) => (
        <StatCard
          key={stat.title}
          {...stat}
          value={stat.value.toLocaleString()}
          description="Live backend count"
        />
      ))}
    </div>
  );
}
