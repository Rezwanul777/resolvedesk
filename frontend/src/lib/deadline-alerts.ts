/**
 * MOCK DEADLINE ALERTS (frontend only). The real backend does this with a scheduler that runs every
 * minute. Here the check runs whenever a staff screen asks for tickets or the dashboard, and each
 * alert is sent once per ticket, deadline and kind.
 *
 * Who is told: every Manager, the assignee, and the escalation contact. A ticket with no owner
 * still alerts the Managers (and the escalation contact), so nothing waits unseen.
 */
import { readConfig } from "@/lib/manager-store";
import { notify } from "@/lib/notify-store";
import { readDb } from "@/lib/tickets-mock";
import { getStaffMembers } from "@/lib/workspaces-mock";
import { warnMinutesOf } from "@/types/manager";
import type { Priority } from "@/types/ticket";

const KEY = "resolvedesk.alerts";

function sent(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as string[];
  } catch {
    /* fall through */
  }
  return [];
}

export function runDeadlineAlerts(workspaceId: string) {
  const cfg = readConfig(workspaceId).deadlines;
  if (!cfg.warnManager) return;
  const db = readDb();
  const done = new Set(sent());
  const managers = getStaffMembers(workspaceId).filter((m) => m.roles.includes("MANAGER")).map((m) => m.id);
  const now = Date.now();
  let changed = false;

  for (const t of db.tickets) {
    if (t.workspaceId !== workspaceId || t.status === "RESOLVED" || t.status === "CLOSED") continue;
    const priority = (t.priority ?? t.requestedUrgency ?? "MEDIUM") as Priority;
    const times = cfg.byPriority[priority];
    const created = new Date(t.createdAt).getTime();
    const hasReply = db.messages.some((m) => m.ticketId === t.id && m.isStaff && m.visibility !== "INTERNAL");
    const clocks: { name: string; due: number; warn: number }[] = [];
    if (!hasReply) clocks.push({ name: "first reply", due: created + times.firstReplyMinutes * 60_000, warn: warnMinutesOf(times, times.firstReplyMinutes) });
    if (!(cfg.pauseWhileWaiting && t.status === "WAITING_FOR_CUSTOMER")) {
      clocks.push({ name: "resolution", due: created + times.resolveMinutes * 60_000, warn: warnMinutesOf(times, times.resolveMinutes) });
    }
    for (const c of clocks) {
      const kind = now > c.due ? "DEADLINE_MISSED" : c.due - now < c.warn * 60_000 ? "DEADLINE_WARNING" : null;
      if (!kind) continue;
      const id = `${t.id}:${c.name}:${kind}`;
      if (done.has(id)) continue;
      done.add(id);
      changed = true;
      const owner = t.assigneeId ? "" : " Nobody owns this ticket yet.";
      notify({
        workspaceId, ticketId: t.id, audience: "staff",
        userIds: [...managers, t.assigneeId, cfg.escalationContactId],
        kind,
        title: kind === "DEADLINE_MISSED" ? `Missed the ${c.name} deadline` : `The ${c.name} deadline is close`,
        body: `${t.ref}: ${t.subject}.${owner}`,
      });
    }
  }
  if (changed) window.localStorage.setItem(KEY, JSON.stringify([...done].slice(-2000)));
}
