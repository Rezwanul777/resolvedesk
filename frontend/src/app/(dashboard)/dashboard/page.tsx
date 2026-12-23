
import {
  ArrowUpRight,
  Ticket,
  Clock3,
  CheckCircle2,
  Users,
  Plus,
  TrendingUp,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const stats = [
  {
    title: "Total Tickets",
    value: "1,284",
    change: "+12.5%",
    icon: Ticket,
  },
  {
    title: "Open Tickets",
    value: "248",
    change: "+5.2%",
    icon: Clock3,
  },
  {
    title: "Resolved Tickets",
    value: "892",
    change: "+18.2%",
    icon: CheckCircle2,
  },
  {
    title: "Active Agents",
    value: "24",
    change: "+2 new",
    icon: Users,
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-sm text-slate-400">
            Wednesday, December 23, 2026
          </p>

          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Dashboard Overview
          </h1>

          <p className="mt-2 text-sm text-slate-300">
            Welcome back! Here's what's happening in your workspace.
          </p>
        </div>

        <Button className="bg-[#477BDB] text-white shadow-lg shadow-blue-950/20 hover:bg-[#376AC6]">
          <Plus className="mr-2 h-4 w-4" />
          Create Ticket
        </Button>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <Card
              key={stat.title}
              className="border-[#3B4C6D] bg-[#293957] text-white shadow-lg shadow-black/5"
            >
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-300">
                    {stat.title}
                  </p>

                  <div className="rounded-xl bg-blue-500/15 p-2.5">
                    <Icon className="h-5 w-5 text-blue-300" />
                  </div>
                </div>

                <div className="mt-5 flex items-end justify-between">
                  <h2 className="text-3xl font-bold tracking-tight">
                    {stat.value}
                  </h2>

                  <span className="flex items-center gap-1 text-xs font-medium text-emerald-400">
                    <TrendingUp className="h-3.5 w-3.5" />
                    {stat.change}
                  </span>
                </div>

                <p className="mt-2 text-xs text-slate-400">
                  Compared to last month
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Dashboard Sections */}
      <div className="grid gap-6 xl:grid-cols-3">
        {/* Ticket Activity */}
        <Card className="border-[#3B4C6D] bg-[#293957] text-white shadow-lg shadow-black/5 xl:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base text-white">
                Ticket Activity
              </CardTitle>

              <p className="mt-1 text-xs text-slate-400">
                Overview of your support activity
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              className="border-[#52688F] bg-transparent text-slate-200 hover:bg-[#354968] hover:text-white"
            >
              This Week
              <ArrowUpRight className="ml-2 h-4 w-4" />
            </Button>
          </CardHeader>

          <CardContent>
            <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-[#52688F] bg-[#1F2B47]/60">
              <TrendingUp className="mb-3 h-10 w-10 text-blue-300" />

              <p className="text-sm font-medium text-slate-200">
                Ticket activity chart
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Recharts integration will go here.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* SLA Performance */}
        <Card className="border-[#3B4C6D] bg-[#293957] text-white shadow-lg shadow-black/5">
          <CardHeader>
            <CardTitle className="text-base text-white">
              SLA Performance
            </CardTitle>

            <p className="text-xs text-slate-400">
              Current service level performance
            </p>
          </CardHeader>

          <CardContent className="space-y-6">
            {[
              {
                label: "Within SLA",
                value: 94,
                color: "bg-emerald-500",
                text: "text-emerald-400",
              },
              {
                label: "At Risk",
                value: 4,
                color: "bg-amber-500",
                text: "text-amber-400",
              },
              {
                label: "Breached",
                value: 2,
                color: "bg-red-500",
                text: "text-red-400",
              },
            ].map((item) => (
              <div key={item.label}>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="text-slate-300">
                    {item.label}
                  </span>

                  <span className={`font-semibold ${item.text}`}>
                    {item.value}%
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-[#1F2B47]">
                  <div
                    className={`h-full rounded-full ${item.color}`}
                    style={{ width: `${item.value}%` }}
                  />
                </div>
              </div>
            ))}

            <div className="rounded-xl border border-blue-400/20 bg-blue-500/10 p-4">
              <p className="text-xs text-slate-300">
                Overall SLA compliance
              </p>

              <p className="mt-1 text-2xl font-bold text-blue-300">
                94.0%
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
