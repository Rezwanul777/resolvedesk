import { request } from "@/lib/api-client";
import { USE_MOCK_API } from "@/lib/auth-api";
import * as mock from "@/lib/notifications-mock";
import type { NotificationList } from "@/types/notification";

/**
 * Notifications for the signed-in person, relative to /api/v1. ALL ASSUMED (not in the backend yet):
 *   GET  /notifications?unread=true&limit=   -> { items: AppNotification[], unreadCount }
 *   POST /notifications/:id/read
 *   POST /notifications/read-all
 * "Live" updates: the screens poll every 15 seconds. When the backend adds Socket.IO, replace the
 * polling in hooks/use-notifications.ts with a socket event that refreshes the same query.
 */
export function listNotifications(query: { unreadOnly?: boolean; limit?: number } = {}): Promise<NotificationList> {
  if (USE_MOCK_API) return mock.listNotifications(query);
  return request<NotificationList>("/notifications", { query: { unread: query.unreadOnly ? "true" : undefined, limit: query.limit } });
}

export function markNotificationRead(id: string): Promise<void> {
  if (USE_MOCK_API) return mock.markNotificationRead(id);
  return request(`/notifications/${encodeURIComponent(id)}/read`, { method: "POST" });
}

export function markAllNotificationsRead(): Promise<void> {
  if (USE_MOCK_API) return mock.markAllNotificationsRead();
  return request("/notifications/read-all", { method: "POST" });
}