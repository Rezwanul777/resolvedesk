"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/notifications-api";

export const notificationKeys = {
  all: ["notifications"] as const,
  list: (limit: number, unreadOnly: boolean) => ["notifications", limit, unreadOnly] as const,
};

/**
 * The signed-in person's notifications. It checks again every 15 seconds and when the window is
 * focused: this stands in for live updates until the backend sends them over a socket.
 */
export function useNotifications(enabled: boolean, limit = 50, unreadOnly = false) {
  return useQuery({
    queryKey: notificationKeys.list(limit, unreadOnly),
    queryFn: () => listNotifications({ limit, unreadOnly }),
    enabled,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  });
}

export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
  });
}

export function useMarkAllRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
  });
}
