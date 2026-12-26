
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bell,
  Menu,
  Search,
  ChevronDown,
  LogOut,
  UserRound,
  Settings,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import DashboardSidebar from "./DashboardSidebar";

type Props = {
  role: "manager" | "customer";
};

export default function DashboardTopbar({ role }: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const title =
    pathname.split("/").filter(Boolean).at(-1)?.replaceAll("-", " ") ??
    "Dashboard";

  const basePath = role === "manager" ? "/Manager" : "/customer";

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="shrink-0 border-slate-200 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </Button>
          </SheetTrigger>

          <SheetContent side="left" className="w-[290px] border-0 p-0">
            <DashboardSidebar
              role={role}
              onNavigate={() => setOpen(false)}
            />
          </SheetContent>
        </Sheet>

        <div className="min-w-0">
          <h1 className="truncate text-lg font-extrabold capitalize text-slate-950 md:text-xl">
            {title}
          </h1>
          <p className="hidden text-xs text-slate-500 sm:block">
            {role === "manager"
              ? "Manage your support operations"
              : "Manage your support requests"}
          </p>
        </div>
      </div>

      <div className="hidden w-full max-w-xs md:block">
        <div className="relative">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <Input
            placeholder={role === "manager" ? "Search tickets..." : "Search my tickets..."}
            className="h-10 border-slate-200 bg-slate-50 pl-9 text-sm"
          />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="relative text-slate-700 hover:bg-slate-100"
        >
          <Link href={`${basePath}/notifications`} aria-label="Notifications">
            <Bell size={19} />
            <span className="absolute right-2 top-2 size-2 rounded-full bg-red-500 ring-2 ring-white" />
          </Link>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="h-11 gap-2 px-2 hover:bg-slate-100"
            >
              <Avatar className="size-8">
                <AvatarFallback className="bg-blue-950 text-xs font-bold text-white">
                  {role === "manager" ? "MA" : "CU"}
                </AvatarFallback>
              </Avatar>

              <span className="hidden text-left sm:block">
                <span className="block text-xs font-bold text-slate-900">
                  {role === "manager" ? "Manager Account" : "Customer Account"}
                </span>
                <span className="block text-[10px] capitalize text-slate-500">
                  {role}
                </span>
              </span>
              <ChevronDown size={15} className="hidden text-slate-500 sm:block" />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href={`${basePath}/profile`}>
                <UserRound className="mr-2 size-4" />
                Profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={`${basePath}/settings`}>
                <Settings className="mr-2 size-4" />
                Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-red-600 focus:text-red-600">
              <LogOut className="mr-2 size-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
