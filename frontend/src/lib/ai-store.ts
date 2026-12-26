/** MOCK storage for AI jobs, priority requests and duplicate links (localStorage). */
import type { AiPriorityPayload } from "@/types/ai";
import type { Priority } from "@/types/ticket";

export type StoredJob = {
  ticketId: string;
  feature: "PRIORITY";
  status: "RUNNING" | "READY" | "FAILED" | "ACCEPTED" | "DISMISSED";
  requestedAt: string;
  readyAt: string;
  /** How many customer messages existed when the job started (to spot "Outdated"). */
  customerMessages: number;
  payload: AiPriorityPayload | null;
  error: string | null;
  idempotencyKey: string;
};

export type StoredPriorityRequest = {
  id: string;
  workspaceId: string;
  ticketId: string;
  requestedPriority: Priority;
  fromPriority: Priority;
  reason: string;
  requestedBy: string;
  requestedAt: string;
  status: "PENDING" | "CONFIRMED" | "REJECTED";
};

export type AiDb = {
  jobs: StoredJob[];
  requests: StoredPriorityRequest[];
};

const KEY = "resolvedesk.ai";

export function readAi(): AiDb {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as AiDb;
  } catch {
    /* fall through */
  }
  return { jobs: [], requests: [] };
}

export function writeAi(db: AiDb) {
  window.localStorage.setItem(KEY, JSON.stringify(db));
}
