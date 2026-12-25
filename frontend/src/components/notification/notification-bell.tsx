"use client";

import Link from "next/link";
import { Bell } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useMarkRead, useNotifications } from "@/hooks/use-notifications";

export function NotificationBell() {
  const { data } = useNotifications(true, 5);
  const markRead = useMarkRead();
  const notifications = data?.items ?? [];
  const unread = data?.unreadCount ?? 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications, ${unread} unread`}>
          <Bell className="size-5" aria-hidden="true" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-semibold text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        {notifications.length === 0 && <p className="p-3 text-sm">No notifications yet</p>}
        {notifications.map((n) => (
          <DropdownMenuItem key={n.id} asChild>
            <Link href={n.href} onClick={() => markRead.mutate(n.id)} className={n.read ? "opacity-60" : "font-semibold"}>
              {n.title}
              <span className="sr-only">{n.read ? " (read)" : " (unread)"}</span>
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}