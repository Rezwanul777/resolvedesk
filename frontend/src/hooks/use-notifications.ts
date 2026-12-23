"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type Notification = { id: string; title: string; href: string; read: boolean };

// Backend route na howa porjonto mock data
const mock: Omit<Notification, "read">[] = [
  { id: "1", title: "New reply on NORTHWIND-00042", href: "/businesses" },
  { id: "2", title: "NORTHWIND-00039 is now Resolved", href: "/businesses" },
];
const KEY = "rd-read-notifications";
const readIds = (): string[] => JSON.parse(localStorage.getItem(KEY) ?? "[]");

export function useNotifications() {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: async (): Promise<Notification[]> => {
      const ids = readIds();
      return mock.map((n) => ({ ...n, read: ids.includes(n.id) }));
    },
  });
}

export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      localStorage.setItem(KEY, JSON.stringify([...new Set([...readIds(), id])]));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });
}