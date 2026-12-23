
"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Bell,
  Search,
  Menu,
  Headset,
  ChevronDown,
  LogOut,
  Settings,
  UserRound,
} from "lucide-react";

import { DashboardSidebar } from "./DashboardSidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function DashboardTopbar() {
  const [search, setSearch] = useState("");

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-800 bg-[#0B1120]/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        {/* Mobile Sidebar */}
        <Sheet>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="text-slate-300 hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>

          <SheetContent
            side="left"
            className="w-72 border-slate-800 bg-[#0B1120] p-0"
          >
            <DashboardSidebar />
          </SheetContent>
        </Sheet>

        <div className="hidden items-center gap-2 text-sm text-slate-500 sm:flex">
          <Headset className="h-4 w-4 text-blue-500" />
          <span>Workspace</span>
          <span>/</span>
          <span className="font-medium text-slate-200">
            Dashboard
          </span>
        </div>

        <span className="text-sm font-semibold text-white sm:hidden">
          Resolve<span className="text-blue-500">Desk</span>
        </span>
      </div>

      {/* Search */}
      <div className="hidden w-full max-w-sm md:block">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tickets, customers..."
            className="h-10 border-slate-800 bg-slate-900/70 pl-10 text-sm text-white placeholder:text-slate-500 focus-visible:ring-blue-500"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 sm:gap-4">
        <Button
          variant="ghost"
          size="icon"
          className="relative text-slate-400 hover:bg-slate-800 hover:text-white"
          asChild
        >
          <Link href="/notifications">
            <Bell className="h-5 w-5" />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-500 ring-2 ring-[#0B1120]" />
          </Link>
        </Button>

        <div className="hidden h-8 w-px bg-slate-800 sm:block" />

        {/* Profile Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-lg p-1.5 transition hover:bg-slate-800">
              <Avatar className="h-9 w-9 border border-slate-700">
                <AvatarImage src="" alt="Profile" />
                <AvatarFallback className="bg-blue-600 text-xs font-bold text-white">
                  AS
                </AvatarFallback>
              </Avatar>

              <div className="hidden text-left md:block">
                <p className="text-sm font-semibold text-slate-100">
                  Admin User
                </p>
                <p className="text-xs text-slate-500">Workspace Admin</p>
              </div>

              <ChevronDown className="hidden h-4 w-4 text-slate-500 md:block" />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            className="w-56 border-slate-800 bg-[#111827] text-slate-200"
          >
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-slate-800" />

            <DropdownMenuItem asChild>
              <Link href="/profile" className="cursor-pointer">
                <UserRound className="mr-2 h-4 w-4" />
                Profile
              </Link>
            </DropdownMenuItem>

            <DropdownMenuItem asChild>
              <Link href="/settings" className="cursor-pointer">
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </Link>
            </DropdownMenuItem>

            <DropdownMenuSeparator className="bg-slate-800" />

            <DropdownMenuItem className="cursor-pointer text-red-400 focus:text-red-400">
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
