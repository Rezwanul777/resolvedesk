/**
 * MOCK AUDIT LOG for platform actions. Records who did what to which business or admin, never
 * anything a customer wrote. The real backend writes these rows itself, on the server.
 */
export type AuditAction =
  | "BUSINESS_CREATED"
  | "BUSINESS_PAID"
  | "BUSINESS_PAUSED"
  | "BUSINESS_RESUMED"
  | "ADMIN_ADDED"
  | "ADMIN_REMOVED";

export type AuditEntry = {
  id: string;
  action: AuditAction;
  actorName: string;
  /** What it was done to, for example a business name or an admin's email. */
  target: string;
  createdAt: string;
};

const KEY = "resolvedesk.audit";

export function readAudit(): AuditEntry[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as AuditEntry[];
  } catch {
    /* fall through */
  }
  return [];
}

export function recordAudit(actorName: string, action: AuditAction, target: string) {
  const all = readAudit();
  all.push({ id: crypto.randomUUID(), action, actorName, target, createdAt: new Date().toISOString() });
  window.localStorage.setItem(KEY, JSON.stringify(all.slice(-500)));
}
