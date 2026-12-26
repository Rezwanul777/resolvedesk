
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Ticket,
  Users,
  UserRound,
  Clock3,
  Workflow,
  ChartNoAxesCombined,
  BookOpen,
  Bell,
  Settings,
  LifeBuoy,
  PlusCircle,
  User,
  LogOut,
  Headset,
  Sparkles,
  File,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

type NavItem = {
  label: string;
  href: string;
  icon: React.ElementType;
};

type Props = {
  role: "manager" | "customer";
  onNavigate?: () => void;
};

const managerGroups = [
  {
    title: "WORKSPACE",
    items: [
      { label: "Dashboard", href: "/Manager", icon: LayoutDashboard },
      { label: "All Tickets", href: "/Manager/tickets", icon: Ticket },
      { label: "Customers", href: "/Manager/customers", icon: Users },
      { label: "Team Management", href: "/Manager/team", icon: UserRound },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { label: "SLA Management", href: "/Manager/sla", icon: Clock3 },
      { label: "Automation", href: "/Manager/automation", icon: Workflow },
      { label: "Analytics", href: "/Manager/analytics", icon: ChartNoAxesCombined },
      { label: "Knowledge Base", href: "/Manager/knowledge-base", icon: BookOpen },
    ],
  },
  {
    title: "PREFERENCES",
    items: [
      { label: "Notifications", href: "/Manager/notifications", icon: Bell },
      { label: "Settings", href: "/Manager/settings", icon: Settings },
      { label: "My Profile", href: "/Manager/profile", icon: User },
    ],
  },
];

const customerGroups = [
  {
    title: "MY WORKSPACE",
    items: [
      { label: "Dashboard", href: "/customer", icon: LayoutDashboard },
      { label: "My Tickets", href: "/customer/tickets", icon: Ticket },
      { label: "Create Ticket", href: "/customer/create-ticket", icon: PlusCircle },
      { label: "Knowledge Base", href: "/customer/knowledge-base", icon: BookOpen },
      { label: "Live Chat Support", href: "/customer/live-chat", icon: Headset },
      { label: "AI Support Assistant", href: "/customer/ai-assistant", icon: Sparkles },
      { label: "Attachment Gallery", href: "/customer/attachments", icon: File },
      { label: "Ticket Tracking", href: "/customer/ticket-tracking", icon: Clock3 },
      { label: "Ticket Reopen", href: "/customer/reopen-ticket", icon: Workflow },
      { label: "Support History", href: "/customer/support-history", icon: ChartNoAxesCombined },
    ],
  },
  {
    title: "ACCOUNT",
    items: [
      { label: "Notifications", href: "/customer/notifications", icon: Bell },
      { label: "My Profile", href: "/customer/profile", icon: User },
      { label: "Settings", href: "/customer/settings", icon: Settings },
    ],
  },
];

export default function DashboardSidebar({
  role,
  onNavigate,
}: Props) {
  const pathname = usePathname();
  const groups = role === "manager" ? managerGroups : customerGroups;

  return (
    <aside className="flex h-full w-full flex-col bg-[#AEC0E6] text-slate-950">
      <div className="flex h-[76px] items-center gap-3 px-6">
        <div className="flex size-10 items-center justify-center rounded-xl bg-blue-950 text-white shadow-md">
          <Headset size={22} />
        </div>
        <div>
          <h2 className="text-xl font-extrabold tracking-tight">
            ResolveDesk
          </h2>
          <p className="text-[10px] font-semibold uppercase tracking-[2px] text-slate-700">
            Support Workspace
          </p>
        </div>
      </div>

      <Separator className="bg-slate-500/20" />

      <div className="px-4 py-5">
        <div className="rounded-xl border border-white/50 bg-white/40 p-3">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-600">
            Current workspace
          </p>
          <div className="mt-2 flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-blue-950 text-xs font-bold text-white">
              RD
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">ResolveDesk Inc.</p>
              <p className="text-xs text-slate-600">
                {role === "manager" ? "Manager Workspace" : "Customer Portal"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-4 pb-5">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="mb-2 px-3 text-[10px] font-extrabold tracking-[1.5px] text-slate-600">
              {group.title}
            </p>

            <div className="space-y-1">
              {group.items.map((item: NavItem) => {
                const active =
                  item.href === `/${role === "manager" ? "Manager" : "customer"}`
                    ? pathname === item.href
                    : pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);

                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-all",
                      active
                        ? "bg-blue-950 text-white shadow-md"
                        : "text-slate-800 hover:bg-white/50 hover:text-blue-950"
                    )}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4">
        <div className="rounded-xl bg-blue-950 p-4 text-white">
          <LifeBuoy size={22} />
          <p className="mt-3 text-sm font-bold">Need some help?</p>
          <p className="mt-1 text-xs leading-5 text-blue-100">
            Our support team is here to help you.
          </p>
          <Link
            href={role === "manager" ? "/Manager/knowledge-base" : "/customer/knowledge-base"}
            onClick={onNavigate}
            className="mt-3 inline-block text-xs font-bold underline underline-offset-4"
          >
            Visit Help Center
          </Link>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/50 bg-white/40 p-3">
          <Avatar className="size-9 border border-white">
            <AvatarFallback className="bg-blue-950 text-xs font-bold text-white">
              {role === "manager" ? "MA" : "CU"}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold">
              {role === "manager" ? "Manager Account" : "Customer Account"}
            </p>
            <p className="text-[10px] capitalize text-slate-600">
              {role}
            </p>
          </div>
          <LogOut size={17} className="text-slate-700" />
        </div>
      </div>
    </aside>
  );
}
