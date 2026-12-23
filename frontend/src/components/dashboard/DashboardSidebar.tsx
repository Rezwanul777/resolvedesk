
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Ticket,
  Users,
  UserRound,
  Clock3,
  BookOpen,
  BarChart3,
  Bell,
  Settings,
  Headset,
  ChevronDown,
  Plus,
  LifeBuoy,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const navigation = [
  {
    title: "WORKSPACE",
    items: [
      { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
      { name: "Tickets", href: "/tickets", icon: Ticket, count: "12" },
      { name: "Customers", href: "/customers", icon: Users },
      { name: "My Team", href: "/team", icon: UserRound },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { name: "SLA & Automation", href: "/sla", icon: Clock3 },
      { name: "Knowledge Base", href: "/knowledge-base", icon: BookOpen },
      { name: "Analytics", href: "/analytics", icon: BarChart3 },
    ],
  },
  {
    title: "PREFERENCES",
    items: [
      { name: "Notifications", href: "/notifications", icon: Bell },
      { name: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

interface DashboardSidebarProps {
  onNavigate?: () => void;
}

export function DashboardSidebar({
  onNavigate,
}: DashboardSidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-full flex-col border-r border-slate-800 bg-[#0B1120]">
      {/* Logo */}
      <div className="flex h-20 items-center gap-3 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-600/20">
          <Headset className="h-6 w-6 text-white" />
        </div>

        <div>
          <h1 className="text-lg font-bold tracking-tight text-white">
            Resolve<span className="text-blue-500">Desk</span>
          </h1>
          <p className="text-[10px] font-medium uppercase tracking-[2px] text-slate-500">
            Support workspace
          </p>
        </div>
      </div>

      <Separator className="bg-slate-800" />

      {/* Workspace */}
      <div className="px-4 py-5">
        <button className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-left transition hover:bg-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/15 text-sm font-bold text-indigo-400">
              AC
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-100">
                Acme Corporation
              </p>
              <p className="text-xs text-slate-500">Free Plan</p>
            </div>
          </div>
          <ChevronDown className="h-4 w-4 text-slate-500" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-7 overflow-y-auto px-4 pb-5">
        {navigation.map((group) => (
          <div key={group.title}>
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[1.8px] text-slate-500">
              {group.title}
            </p>

            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/dashboard"
                    ? pathname === item.href
                    : pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "group flex items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-all",
                      active
                        ? "bg-blue-600/15 font-semibold text-blue-400"
                        : "text-slate-400 hover:bg-slate-800/80 hover:text-white"
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-[18px] w-[18px]" />
                      {item.name}
                    </span>

                    {item.count && (
                      <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                        {item.count}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Help Card */}
      <div className="p-4">
        <div className="rounded-xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-950 p-4">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400">
            <LifeBuoy className="h-5 w-5" />
          </div>

          <p className="text-sm font-semibold text-white">
            Need some help?
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Our support team is here to help you.
          </p>

          <Button
            size="sm"
            className="mt-3 w-full bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            Contact Support
          </Button>
        </div>

        <div className="mt-4 flex items-center justify-between px-2 text-xs text-slate-600">
          <span>ResolveDesk</span>
          <span>v1.0.0</span>
        </div>
      </div>
    </aside>
  );
}
