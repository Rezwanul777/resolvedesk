"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { AppNotification } from "@/types/notification";
import { useCurrentUser } from "@/hooks/use-auth";
import { useMarkAllRead, useMarkRead, useNotifications } from "@/hooks/use-notifications";
import { timeAgo } from "@/lib/time-ago";
import { cn } from "@/lib/utils";

/** /notifications */
export function NotificationsPage() {
  const router = useRouter();
  const { data: user, isPending: userPending } = useCurrentUser();
  const [onlyUnread, setOnlyUnread] = useState(false);
  const list = useNotifications(!!user, 100, onlyUnread);
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();

  if (userPending) return <div className="h-48 animate-pulse rounded-xl bg-background" aria-label="Loading" />;
  if (!user) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 p-6" role="alert">
          <h1 className="text-2xl font-bold">Sign in to see your notifications</h1>
          <Button asChild><Link href="/sign-in?next=/notifications">Sign in</Link></Button>
        </CardContent>
      </Card>
    );
  }

  const unread = list.data?.unreadCount ?? 0;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-bold leading-tight">Notifications</h1>
        <Button variant="outline" disabled={unread === 0 || markAll.isPending} onClick={() => markAll.mutate()}>Mark all as read</Button>
      </div>
      <div className="flex gap-2" role="group" aria-label="Filter">
        {[false, true].map((v) => (
          <button
            key={String(v)}
            type="button"
            aria-pressed={onlyUnread === v}
            onClick={() => setOnlyUnread(v)}
            className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", onlyUnread === v ? "border-primary bg-accent text-accent-foreground" : "bg-card hover:bg-secondary")}
          >
            {v ? `Unread (${unread})` : "All"}
          </button>
        ))}
      </div>
      {list.isPending ? (
        <div className="h-40 animate-pulse rounded-xl bg-background" aria-label="Loading" />
      ) : list.isError ? (
        <p role="alert" className="text-destructive">{list.error.message}</p>
      ) : list.data.items.length === 0 ? (
        <Card><CardContent className="p-6 text-[15px] text-muted-foreground" role="status">{onlyUnread ? "You are all caught up." : "Nothing here yet. We will tell you when a ticket changes."}</CardContent></Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Rows items={list.data.items} onOpen={(n) => {
              if (!n.read) markRead.mutate(n.id);
              router.push(n.href);
            }} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/** Rendered only after the list has loaded, so reading the clock here is safe. */
function Rows({ items, onOpen }: { items: AppNotification[]; onOpen: (n: AppNotification) => void }) {
  const [now] = useState(() => Date.now());
  return (
    <ul className="divide-y">
      {items.map((n) => (
        <li key={n.id}>
          <button
            type="button"
            className={cn("flex w-full flex-col gap-0.5 px-5 py-4 text-left hover:bg-secondary", !n.read && "bg-accent/40")}
            onClick={() => onOpen(n)}
          >
            <span className="flex items-center gap-2 text-[16px] font-semibold">
              {!n.read && <span className="size-2 rounded-full bg-primary" aria-label="Unread" />}
              {n.title}
            </span>
            <span className="text-[15px] text-muted-foreground">{n.body}</span>
            <span className="text-sm text-muted-foreground">{n.businessName} · {timeAgo(n.createdAt, now)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}