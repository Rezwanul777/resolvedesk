
"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Bell,
  Search,
  Menu,
  ChevronDown,
  LogOut,
  Settings,
  UserRound,
} from "lucide-react";

import { DashboardSidebar } from "./DashboardSidebar";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";

import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function DashboardTopbar() {
  const [search, setSearch] = useState("");

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#3B4C6D] bg-[#1F2B47]/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      {/* Left Section */}
      <div className="flex items-center gap-3">
        <Sheet>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="text-slate-200 hover:bg-[#344563] hover:text-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>

          <SheetContent
            side="left"
            className="w-72 border-[#91A6D1] bg-[#AEC0E6] p-0"
          >
            <DashboardSidebar />
          </SheetContent>
        </Sheet>

        <div className="hidden items-center gap-2 text-sm text-slate-400 sm:flex">
          <span>Workspace</span>
          <span>/</span>
          <span className="font-semibold text-white">
            Dashboard
          </span>
        </div>

        <span className="text-sm font-bold text-white sm:hidden">
          Resolve<span className="text-blue-400">Desk</span>
        </span>
      </div>

      {/* Search */}
      <div className="hidden w-full max-w-sm md:block">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tickets, customers..."
            className="h-10 border-[#435574] bg-[#293957] pl-10 text-sm text-white placeholder:text-slate-400 focus-visible:ring-blue-400"
          />
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-2 sm:gap-4">
        <Button
          variant="ghost"
          size="icon"
          className="relative text-slate-300 hover:bg-[#344563] hover:text-white"
          asChild
        >
          <Link href="/notifications">
            <Bell className="h-5 w-5" />

            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-400 ring-2 ring-[#1F2B47]" />
          </Link>
        </Button>

        <div className="hidden h-8 w-px bg-[#435574] sm:block" />

        {/* User Profile */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2 rounded-lg p-1.5 transition hover:bg-[#344563]"
            >
              <Avatar className="h-9 w-9 border-2 border-[#647DA8]">
                <AvatarImage
                  src="/images/user-avatar.png"
                  alt="Admin User"
                />

                <AvatarFallback className="bg-blue-600 text-xs font-bold text-white">
                  AU
                </AvatarFallback>
              </Avatar>

              <div className="hidden text-left md:block">
                <p className="text-sm font-semibold text-white">
                  Admin User
                </p>

                <p className="text-xs text-slate-400">
                  Workspace Admin
                </p>
              </div>

              <ChevronDown className="hidden h-4 w-4 text-slate-400 md:block" />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            className="w-52 border-[#435574] bg-[#293957] text-slate-100"
          >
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

            <DropdownMenuSeparator className="bg-[#435574]" />

            <DropdownMenuItem className="cursor-pointer text-red-400 focus:bg-red-500/10 focus:text-red-400">
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
