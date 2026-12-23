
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
} from "lucide-react";

import { cn } from "@/lib/utils";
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
    <aside className="flex h-full w-full flex-col border-r border-[#9BAFD8] bg-[#AEC0E6] text-[#243451]">
      {/* Logo */}
      <div className="flex h-20 items-center gap-3 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#315FAE] shadow-lg shadow-blue-900/20">
          <Headset className="h-6 w-6 text-white" />
        </div>

        <div>
          <h1 className="text-lg font-bold tracking-tight text-[#1F2B47]">
            Resolve<span className="text-[#315FAE]">Desk</span>
          </h1>
          <p className="text-[10px] font-semibold uppercase tracking-[2px] text-[#52688F]">
            Support workspace
          </p>
        </div>
      </div>

      <Separator className="bg-[#91A6D1]" />

      {/* Workspace Switcher */}
      <div className="px-4 py-5">
        <button
          type="button"
          className="flex w-full items-center justify-between rounded-xl border border-[#91A6D1] bg-[#C4D2EE] p-3 text-left transition hover:bg-[#D0DCF2]"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#315FAE] text-sm font-bold text-white">
              AC
            </div>

            <div>
              <p className="text-sm font-semibold text-[#1F2B47]">
                Acme Corporation
              </p>
              <p className="text-xs text-[#52688F]">Free Plan</p>
            </div>
          </div>

          <ChevronDown className="h-4 w-4 text-[#52688F]" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-7 overflow-y-auto px-4 pb-5">
        {navigation.map((group) => (
          <div key={group.title}>
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[1.8px] text-[#647A9F]">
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
                        ? "bg-[#315FAE] font-semibold text-white shadow-md shadow-blue-900/10"
                        : "text-[#344B72] hover:bg-[#C4D2EE] hover:text-[#1F2B47]"
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-[18px] w-[18px]" />
                      {item.name}
                    </span>

                    {item.count && (
                      <span
                        className={cn(
                          "rounded-md px-2 py-0.5 text-xs",
                          active
                            ? "bg-white/15 text-white"
                            : "bg-[#D2DDF2] text-[#344B72]"
                        )}
                      >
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

      {/* Footer */}
      <div className="border-t border-[#91A6D1] px-6 py-4">
        <div className="flex items-center justify-between text-xs font-medium text-[#52688F]">
          <span>ResolveDesk</span>
          <span>v1.0.0</span>
        </div>
      </div>
    </aside>
  );
}
