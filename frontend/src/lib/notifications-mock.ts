import { ApiError } from "@/lib/api-client";
import { getCurrentUser } from "@/lib/auth-mock";
import { markAllRead, markRead, notificationsOf } from "@/lib/notify-store";
import type { NotificationList } from "@/types/notification";

async function me() {
  const user = await getCurrentUser();
  if (!user) throw new ApiError("Sign in first.", { status: 401 });
  return user;
}

export async function listNotifications(query: { unreadOnly?: boolean; limit?: number }): Promise<NotificationList> {
  const user = await me();
  const all = notificationsOf(user.id);
  const unreadCount = all.filter((n) => !n.read).length;
  const filtered = query.unreadOnly ? all.filter((n) => !n.read) : all;
  return { items: filtered.slice(0, query.limit ?? 50), unreadCount };
}

export async function markNotificationRead(id: string): Promise<void> {
  markRead((await me()).id, id);
}

export async function markAllNotificationsRead(): Promise<void> {
  markAllRead((await me()).id);
}