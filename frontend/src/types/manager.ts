import type { Priority } from "@/types/ticket";
import type { SavedReply } from "@/types/agent";

export type { SavedReply };

/** What the Manager sets up for one business. */
export type BusinessSettings = {
  name: string;
  slug: string;
  timeZone: string;
  portalEnabled: boolean;
  aiEnabled: boolean;
  emailOnEveryReply: boolean;
};

export type SettingsInput = Partial<Pick<BusinessSettings, "name" | "timeZone" | "portalEnabled" | "aiEnabled" | "emailOnEveryReply">>;

export type StaffRole = "AGENT" | "MANAGER";

export type MemberRow = {
  /** The user id, or "invite:<email>" while the person has not joined yet. */
  id: string;
  name: string | null;
  email: string;
  role: StaffRole;
  status: "ACTIVE" | "INVITED";
  /** Only in demo mode: the real backend emails this link. */
  inviteLink?: string;
};

export type InviteInput = { email: string; role: StaffRole };

export type TeamView = {
  id: string;
  name: string;
  isDefault: boolean;
  members: { id: string; name: string }[];
  categories: string[];
};

export type SaveTeamInput = { id?: string; name: string; memberIds: string[]; isDefault: boolean };

export type ManagerCategory = {
  id: string;
  name: string;
  teamId: string;
  teamName: string;
  active: boolean;
  ticketCount: number;
};

export type SaveCategoryInput = { id?: string; name: string; teamId: string; active: boolean };

export type DeadlineTimes = { firstReplyMinutes: number; resolveMinutes: number };

export type DeadlinePolicy = {
  byPriority: Record<Priority, DeadlineTimes>;
  workingHoursOnly: boolean;
  /** "HH:MM" in the business time zone. */
  opens: string;
  closes: string;
  /** 0 = Sunday ... 6 = Saturday */
  workingDays: number[];
  pauseWhileWaiting: boolean;
  warnManager: boolean;
};

export const DURATION_CHOICES = [15, 30, 60, 120, 240, 480, 1440, 2880, 4320, 7200] as const;

export function formatMinutes(total: number): string {
  if (total < 60) return `${total} minutes`;
  if (total < 1440) {
    const h = total / 60;
    return `${h} ${h === 1 ? "hour" : "hours"}`;
  }
  const d = total / 1440;
  return `${d} ${d === 1 ? "day" : "days"}`;
}

export type SaveSavedReplyInput = { id?: string; title: string; body: string };

export type DashboardPeriod = "1d" | "7d" | "30d";

export type AtRiskTicket = {
  id: string;
  ref: string;
  subject: string;
  assignee: string | null;
  kind: "FIRST_REPLY" | "RESOLUTION";
  dueAt: string;
  overdue: boolean;
};

export type Dashboard = {
  period: DashboardPeriod;
  open: number;
  unassigned: number;
  overdueFirstReply: number;
  overdueResolution: number;
  /** Percent of first replies sent in time, or null when there were none. */
  firstReplyOnTime: number | null;
  /** Average minutes from creation to resolved, or null. */
  averageResolutionMinutes: number | null;
  /** Average stars (1 to 5) from customer ratings in the period, or null when none. */
  averageRating: number | null;
  ratingCount: number;
  workload: { name: string; open: number }[];
  byStatus: { status: string; count: number }[];
  atRisk: AtRiskTicket[];
};

export type Invitation = {
  workspaceName: string;
  workspaceSlug: string;
  role: StaffRole;
  email: string;
};

export const DEFAULT_DEADLINES: DeadlinePolicy = {
  byPriority: {
    URGENT: { firstReplyMinutes: 30, resolveMinutes: 240 },
    HIGH: { firstReplyMinutes: 120, resolveMinutes: 480 },
    MEDIUM: { firstReplyMinutes: 240, resolveMinutes: 2880 },
    LOW: { firstReplyMinutes: 1440, resolveMinutes: 7200 },
  },
  workingHoursOnly: true,
  opens: "09:00",
  closes: "18:00",
  workingDays: [0, 1, 2, 3, 4],
  pauseWhileWaiting: true,
  warnManager: true,
};