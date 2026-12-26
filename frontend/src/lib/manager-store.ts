/**
 * Mock storage for what a Manager sets up (teams, categories, deadlines, saved replies, switches).
 * Shared by the customer, agent and manager mocks, so a category a Manager hides disappears
 * from the customer's form. The real backend keeps this in its own tables.
 */
import type { Category } from "@/types/ticket";
import type { SavedReply } from "@/types/agent";
import { DEFAULT_DEADLINES, type DeadlinePolicy } from "@/types/manager";

export type StoredTeam = { id: string; name: string; isDefault: boolean; memberIds: string[] };
export type StoredCategory = { id: string; name: string; teamId: string; active: boolean };

export type BusinessConfig = {
  teams: StoredTeam[];
  categories: StoredCategory[];
  deadlines: DeadlinePolicy;
  savedReplies: SavedReply[];
  aiEnabled: boolean;
  emailOnEveryReply: boolean;
};

const KEY = "resolvedesk.manager";
const NORTHWIND = "ws-northwind";

function seedFor(workspaceId: string): BusinessConfig {
  if (workspaceId === NORTHWIND) {
    return {
      teams: [
        { id: "team-general", name: "General support", isDefault: true, memberIds: ["demo-priya", "demo-sam"] },
        { id: "team-billing", name: "Billing", isDefault: false, memberIds: ["demo-sam"] },
        { id: "team-logistics", name: "Logistics", isDefault: false, memberIds: ["demo-priya"] },
      ],
      categories: [
        { id: "cat-delivery", name: "Delivery", teamId: "team-logistics", active: true },
        { id: "cat-payment", name: "Payment", teamId: "team-billing", active: true },
        { id: "cat-account", name: "Account", teamId: "team-general", active: true },
        { id: "cat-other", name: "Other", teamId: "team-general", active: true },
      ],
      deadlines: structuredClone(DEFAULT_DEADLINES),
      savedReplies: [
        { id: "sr-order", title: "Ask for the order number", body: "Hi, thanks for getting in touch. Could you send me your order number so I can look into this for you?" },
        { id: "sr-refund", title: "Refund timeline", body: "We have started your refund. It usually appears on your statement within 5 to 7 working days. If it has not arrived after that, reply here and we will chase it." },
        { id: "sr-resolved", title: "Check if it is solved", body: "I believe this is sorted now. Please reply if anything is still wrong. Otherwise we will close this request in a few days." },
      ],
      aiEnabled: true,
      emailOnEveryReply: true,
    };
  }
  // The real backend creates a default team and category with every new business.
  const teamId = `team-default-${workspaceId}`;
  return {
    teams: [{ id: teamId, name: "General support", isDefault: true, memberIds: [] }],
    categories: [
      { id: `cat-general-${workspaceId}`, name: "General", teamId, active: true },
      { id: `cat-other-${workspaceId}`, name: "Other", teamId, active: true },
    ],
    deadlines: structuredClone(DEFAULT_DEADLINES),
    savedReplies: [],
    aiEnabled: true,
    emailOnEveryReply: true,
  };
}

function readAll(): Record<string, BusinessConfig> {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Record<string, BusinessConfig>;
  } catch {
    /* fall through */
  }
  return {};
}

export function readConfig(workspaceId: string): BusinessConfig {
  const config = readAll()[workspaceId] ?? seedFor(workspaceId);
  // Data saved by an earlier step has no warning minutes or escalation contact: fill them in.
  const d = config.deadlines;
  for (const p of Object.keys(d.byPriority) as (keyof typeof d.byPriority)[]) {
    d.byPriority[p].warningMinutes ??= DEFAULT_DEADLINES.byPriority[p].warningMinutes;
  }
  d.escalationContactId ??= null;
  return config;
}

export function writeConfig(workspaceId: string, config: BusinessConfig) {
  const all = readAll();
  all[workspaceId] = config;
  window.localStorage.setItem(KEY, JSON.stringify(all));
}

/** Every category, including hidden ones. Used to show the name on old tickets. */
export function allCategories(workspaceId: string): Category[] {
  return readConfig(workspaceId).categories.map((c) => ({ id: c.id, name: c.name }));
}

/** Only the categories a customer may pick for a new request. */
export function activeCategories(workspaceId: string): Category[] {
  return readConfig(workspaceId)
    .categories.filter((c) => c.active)
    .map((c) => ({ id: c.id, name: c.name }));
}
