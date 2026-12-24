"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";

import { useMarkAllRead, useMarkRead, useNotifications } from "@/hooks/use-notifications";
import { timeAgo } from "@/lib/time-ago";

/** The bell in the header: unread count and the 5 latest. It checks again every 15 seconds. */
export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const { data } = useNotifications(true, 5);
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const unread = data?.unreadCount ?? 0;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        className="relative flex size-11 items-center justify-center rounded-md hover:bg-secondary"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
      >
        <Bell className="size-5" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 flex min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-xs font-bold leading-5 text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(22rem,90vw)] rounded-xl border bg-card shadow-lg" role="region" aria-label="Notifications">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <h2 className="text-[15px] font-semibold">Notifications</h2>
            {unread > 0 && (
              <button type="button" className="text-sm font-semibold text-primary hover:underline" onClick={() => markAll.mutate()}>
                Mark all read
              </button>
            )}
          </div>
          {data && data.items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">Nothing new yet.</p>
          ) : (
            <ul className="max-h-96 overflow-y-auto">
              {(data?.items ?? []).map((n) => (
                <li key={n.id} className="border-b last:border-b-0">
                  <button
                    type="button"
                    className="flex w-full flex-col gap-0.5 px-4 py-3 text-left hover:bg-secondary"
                    onClick={() => {
                      if (!n.read) markRead.mutate(n.id);
                      setOpen(false);
                      router.push(n.href);
                    }}
                  >
                    <span className="flex items-center gap-2 text-[15px] font-semibold">
                      {!n.read && <span className="size-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
                      {n.title}
                    </span>
                    <span className="text-sm text-muted-foreground">{n.body}</span>
                    <span className="text-xs text-muted-foreground">{n.businessName} · {timeAgo(n.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t px-4 py-2.5">
            <Link href="/notifications" className="text-sm font-semibold text-primary hover:underline" onClick={() => setOpen(false)}>
              See all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}