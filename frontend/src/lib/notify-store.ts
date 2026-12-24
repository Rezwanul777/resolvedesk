/**
 * MOCK NOTIFICATIONS (frontend only). The ticket mocks call `notify` when something happens, the
 * way the real backend creates notification rows (and pushes them over a socket).
 */
import { findWorkspaceById } from "@/lib/workspaces-mock";
import type { AppNotification, NotificationKind } from "@/types/notification";

type Stored = AppNotification & { userId: string };

const KEY = "resolvedesk.notifications";
const KEEP = 100;

function readAll(): Stored[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Stored[];
  } catch {
    /* fall through */
  }
  return [];
}

function writeAll(all: Stored[]) {
  window.localStorage.setItem(KEY, JSON.stringify(all.slice(-KEEP * 20)));
}

/**
 * Tell people about a ticket. `audience` decides the link: customers open /tickets/<id>,
 * staff open /agent/tickets/<id>. Pass the person who caused it as `exceptUserId` so they
 * are not told about their own action.
 */
export function notify(input: {
  workspaceId: string;
  ticketId: string;
  audience: "customer" | "staff";
  userIds: (string | null | undefined)[];
  exceptUserId?: string;
  kind: NotificationKind;
  title: string;
  body: string;
}) {
  const workspace = findWorkspaceById(input.workspaceId);
  if (!workspace) return;
  const href =
    input.audience === "customer"
      ? `/b/${workspace.slug}/tickets/${input.ticketId}`
      : `/b/${workspace.slug}/agent/tickets/${input.ticketId}`;
  const all = readAll();
  const seen = new Set<string>();
  for (const userId of input.userIds) {
    if (!userId || userId === input.exceptUserId || seen.has(userId)) continue;
    seen.add(userId);
    all.push({
      id: crypto.randomUUID(),
      userId,
      kind: input.kind,
      title: input.title,
      body: input.body,
      href,
      businessName: workspace.name,
      createdAt: new Date().toISOString(),
      read: false,
    });
  }
  writeAll(all);
}

export function notificationsOf(userId: string): AppNotification[] {
  return readAll()
    .filter((n) => n.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(({ userId: _u, ...n }) => (void _u, n));
}

export function markRead(userId: string, id: string) {
  const all = readAll();
  for (const n of all) if (n.userId === userId && n.id === id) n.read = true;
  writeAll(all);
}

export function markAllRead(userId: string) {
  const all = readAll();
  for (const n of all) if (n.userId === userId) n.read = true;
  writeAll(all);
}