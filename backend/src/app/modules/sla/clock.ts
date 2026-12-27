import type { Priority } from "../../../generated/prisma/client.js";

export function slaStatus(t: {dueAt:Date; warnAt:Date; completedAt:Date|null}, now:Date) {
  if (t.completedAt) return t.completedAt <= t.dueAt ? "MET" : "BREACHED";
  if (now > t.dueAt) return "BREACHED";
  return now >= t.warnAt ? "WARNING" : "RUNNING";
}

export function nextPriority(p:Priority):Priority {
  return ({LOW:"MEDIUM", MEDIUM:"HIGH", HIGH:"URGENT", URGENT:"URGENT"} as const)[p];
}
