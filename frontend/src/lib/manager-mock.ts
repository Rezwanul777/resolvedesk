/**
 * MOCK MANAGER API (frontend only). Same localStorage data as the other mocks.
 * Only a Manager of the business may use it (agents and the super admin get 403).
 */
import { ApiError } from "@/lib/api-client";
import { findMockUserById, getCurrentUser } from "@/lib/auth-mock";
import { runDeadlineAlerts } from "@/lib/deadline-alerts";
import { readConfig, writeConfig } from "@/lib/manager-store";
import { readDb, requireUser, writeDb } from "@/lib/tickets-mock";
import {
  acceptInvitationByToken,
  findWorkspaceById,
  getInvitationByToken,
  getStaffMembers,
  inviteStaff,
  isManagerOf,
  listStaffRows,
  removeStaff,
  resendInvite,
  setStaffRole,
  updateWorkspaceFields,
} from "@/lib/workspaces-mock";
import type { SavedReply } from "@/types/agent";
import {
  DURATION_CHOICES,
  warnMinutesOf,
  type DashboardFilters,
  type BusinessSettings,
  type Dashboard,
  type DashboardPeriod,
  type DeadlinePolicy,
  type InviteInput,
  type Invitation,
  type ManagerCategory,
  type MemberRow,
  type SaveCategoryInput,
  type SaveSavedReplyInput,
  type SaveTeamInput,
  type SettingsInput,
  type StaffRole,
  type TeamView,
} from "@/types/manager";
import { PRIORITY_ORDER, STAFF_STATUS_LABEL, STATUS_ORDER, type Priority } from "@/types/ticket";

const wait = (ms = 450) => new Promise((resolve) => setTimeout(resolve, ms));

async function requireManager(workspaceId: string) {
  const user = await requireUser();
  if (!isManagerOf(workspaceId, user.id)) {
    throw new ApiError("Forbidden. You don't have permission to access this resource.", {
      status: 403,
      code: "FORBIDDEN",
    });
  }
  return user;
}

const fieldError = (field: string, message: string) =>
  new ApiError(message, { status: 400, code: "VALIDATION_ERROR", fields: { [field]: message } });

// ---- Settings ------------------------------------------------------------------------

export async function getSettings(workspaceId: string): Promise<BusinessSettings> {
  await wait(250);
  await requireManager(workspaceId);
  const w = findWorkspaceById(workspaceId);
  if (!w) throw new ApiError("Business not found.", { status: 404 });
  const cfg = readConfig(workspaceId);
  return {
    name: w.name,
    slug: w.slug,
    timeZone: w.timeZone,
    portalEnabled: w.portalEnabled,
    aiEnabled: cfg.aiEnabled,
    emailOnEveryReply: cfg.emailOnEveryReply,
  };
}

export async function updateSettings(workspaceId: string, input: SettingsInput): Promise<BusinessSettings> {
  await wait();
  await requireManager(workspaceId);
  if (input.name !== undefined && input.name.trim().length < 2) {
    throw fieldError("name", "Use at least 2 characters.");
  }
  updateWorkspaceFields(workspaceId, input);
  const cfg = readConfig(workspaceId);
  if (input.aiEnabled !== undefined) cfg.aiEnabled = input.aiEnabled;
  if (input.emailOnEveryReply !== undefined) cfg.emailOnEveryReply = input.emailOnEveryReply;
  writeConfig(workspaceId, cfg);
  return getSettings(workspaceId);
}

// ---- Members -------------------------------------------------------------------------

export async function listMembers(workspaceId: string): Promise<MemberRow[]> {
  await wait(300);
  await requireManager(workspaceId);
  return listStaffRows(workspaceId);
}

export async function inviteMember(workspaceId: string, input: InviteInput): Promise<MemberRow> {
  await wait();
  await requireManager(workspaceId);
  if (!/^\S+@\S+\.\S+$/.test(input.email.trim())) throw fieldError("email", "Enter a valid email address.");
  return inviteStaff(workspaceId, input);
}

export async function changeMemberRole(workspaceId: string, id: string, role: StaffRole): Promise<MemberRow> {
  await wait();
  await requireManager(workspaceId);
  return setStaffRole(workspaceId, id, role);
}

export async function removeMember(workspaceId: string, id: string): Promise<void> {
  await wait();
  await requireManager(workspaceId);
  removeStaff(workspaceId, id);
  // They leave their teams, and their open tickets go back to the pool.
  const cfg = readConfig(workspaceId);
  for (const t of cfg.teams) t.memberIds = t.memberIds.filter((m) => m !== id);
  writeConfig(workspaceId, cfg);
  const db = readDb();
  for (const t of db.tickets) if (t.workspaceId === workspaceId && t.assigneeId === id) t.assigneeId = null;
  writeDb(db);
}

export async function resendMemberInvite(workspaceId: string, id: string): Promise<MemberRow> {
  await wait(300);
  await requireManager(workspaceId);
  return resendInvite(workspaceId, id);
}

// ---- Teams ---------------------------------------------------------------------------

function teamViews(workspaceId: string): TeamView[] {
  const cfg = readConfig(workspaceId);
  const staff = getStaffMembers(workspaceId);
  return cfg.teams.map((t) => ({
    id: t.id,
    name: t.name,
    isDefault: t.isDefault,
    members: t.memberIds.flatMap((id) => {
      const s = staff.find((m) => m.id === id);
      return s ? [{ id, name: s.name }] : [];
    }),
    categories: cfg.categories.filter((c) => c.teamId === t.id).map((c) => c.name),
  }));
}

export async function listTeams(workspaceId: string): Promise<TeamView[]> {
  await wait(300);
  await requireManager(workspaceId);
  return teamViews(workspaceId);
}

export async function saveTeam(workspaceId: string, input: SaveTeamInput): Promise<TeamView[]> {
  await wait();
  await requireManager(workspaceId);
  const cfg = readConfig(workspaceId);
  const name = input.name.trim();
  if (name.length < 2 || name.length > 40) throw fieldError("name", "Use 2 to 40 characters.");
  if (cfg.teams.some((t) => t.id !== input.id && t.name.toLowerCase() === name.toLowerCase())) {
    throw fieldError("name", "A team with this name already exists.");
  }
  const staffIds = new Set(getStaffMembers(workspaceId).map((m) => m.id));
  const memberIds = input.memberIds.filter((id) => staffIds.has(id));
  const existing = input.id ? cfg.teams.find((t) => t.id === input.id) : undefined;
  if (input.id && !existing) throw new ApiError("Team not found.", { status: 404 });
  if (existing?.isDefault && !input.isDefault) {
    throw fieldError("isDefault", "Choose another team as the default first.");
  }
  if (input.isDefault) for (const t of cfg.teams) t.isDefault = false;
  if (existing) {
    Object.assign(existing, { name, memberIds, isDefault: input.isDefault });
  } else {
    cfg.teams.push({ id: crypto.randomUUID(), name, memberIds, isDefault: input.isDefault });
  }
  if (!cfg.teams.some((t) => t.isDefault)) cfg.teams[0].isDefault = true;
  writeConfig(workspaceId, cfg);
  return teamViews(workspaceId);
}

export async function deleteTeam(workspaceId: string, teamId: string): Promise<TeamView[]> {
  await wait();
  await requireManager(workspaceId);
  const cfg = readConfig(workspaceId);
  const team = cfg.teams.find((t) => t.id === teamId);
  if (!team) throw new ApiError("Team not found.", { status: 404 });
  if (team.isDefault) throw new ApiError("The default team cannot be deleted. Choose another default first.", { status: 409 });
  if (cfg.categories.some((c) => c.teamId === teamId)) {
    throw new ApiError("This team still receives a category. Move the category to another team first.", { status: 409 });
  }
  cfg.teams = cfg.teams.filter((t) => t.id !== teamId);
  writeConfig(workspaceId, cfg);
  return teamViews(workspaceId);
}

// ---- Categories ----------------------------------------------------------------------

function categoryViews(workspaceId: string): ManagerCategory[] {
  const cfg = readConfig(workspaceId);
  const tickets = readDb().tickets.filter((t) => t.workspaceId === workspaceId);
  return cfg.categories.map((c) => ({
    id: c.id,
    name: c.name,
    teamId: c.teamId,
    teamName: cfg.teams.find((t) => t.id === c.teamId)?.name ?? "No team",
    active: c.active,
    ticketCount: tickets.filter((t) => t.categoryId === c.id).length,
  }));
}

export async function listManagerCategories(workspaceId: string): Promise<ManagerCategory[]> {
  await wait(300);
  await requireManager(workspaceId);
  return categoryViews(workspaceId);
}

export async function saveCategory(workspaceId: string, input: SaveCategoryInput): Promise<ManagerCategory[]> {
  await wait();
  await requireManager(workspaceId);
  const cfg = readConfig(workspaceId);
  const name = input.name.trim();
  if (name.length < 2 || name.length > 40) throw fieldError("name", "Use 2 to 40 characters.");
  if (cfg.categories.some((c) => c.id !== input.id && c.name.toLowerCase() === name.toLowerCase())) {
    throw fieldError("name", "A category with this name already exists.");
  }
  if (!cfg.teams.some((t) => t.id === input.teamId)) throw fieldError("teamId", "Choose a team.");
  const existing = input.id ? cfg.categories.find((c) => c.id === input.id) : undefined;
  if (input.id && !existing) throw new ApiError("Category not found.", { status: 404 });
  const next = { name, teamId: input.teamId, active: input.active };
  if (existing) Object.assign(existing, next);
  else cfg.categories.push({ id: crypto.randomUUID(), ...next });
  if (!cfg.categories.some((c) => c.active)) {
    throw new ApiError("Keep at least one category visible, or customers cannot send requests.", {
      status: 409,
      code: "NO_ACTIVE_CATEGORY",
    });
  }
  writeConfig(workspaceId, cfg);
  return categoryViews(workspaceId);
}

// ---- Deadlines -----------------------------------------------------------------------

export async function getDeadlines(workspaceId: string): Promise<DeadlinePolicy> {
  await wait(250);
  await requireManager(workspaceId);
  return readConfig(workspaceId).deadlines;
}

export async function saveDeadlines(workspaceId: string, policy: DeadlinePolicy): Promise<DeadlinePolicy> {
  await wait();
  await requireManager(workspaceId);
  for (const p of PRIORITY_ORDER) {
    const t = policy.byPriority[p];
    if (!DURATION_CHOICES.includes(t.firstReplyMinutes as never) || !DURATION_CHOICES.includes(t.resolveMinutes as never)) {
      throw new ApiError("Choose a time from the list.", { status: 400 });
    }
    if (t.resolveMinutes < t.firstReplyMinutes) {
      throw new ApiError(`For ${p.toLowerCase()} priority, resolving cannot be sooner than the first reply.`, {
        status: 400,
        fields: { [`resolve-${p}`]: "Resolving cannot be sooner than the first reply." },
      });
    }
  }
  for (const p of PRIORITY_ORDER) {
    const t = policy.byPriority[p];
    if (!DURATION_CHOICES.includes(t.warningMinutes as never) || t.warningMinutes > t.firstReplyMinutes) {
      throw new ApiError(`For ${p.toLowerCase()} priority, warn at or before the first-reply time.`, {
        status: 400,
        fields: { [`warn-${p}`]: "Choose a warning time that is not longer than the first-reply time." },
      });
    }
  }
  if (policy.escalationContactId && !getStaffMembers(workspaceId).some((m) => m.id === policy.escalationContactId)) {
    throw fieldError("escalationContactId", "Choose someone from your team.");
  }
  if (policy.workingHoursOnly) {
    if (policy.closes <= policy.opens) throw fieldError("closes", "Closing time must be after opening time.");
    if (policy.workingDays.length === 0) throw fieldError("workingDays", "Choose at least one working day.");
  }
  const cfg = readConfig(workspaceId);
  cfg.deadlines = policy;
  writeConfig(workspaceId, cfg);
  return policy;
}

// ---- Saved replies -------------------------------------------------------------------

export async function listSavedRepliesForManager(workspaceId: string): Promise<SavedReply[]> {
  await wait(250);
  await requireManager(workspaceId);
  return readConfig(workspaceId).savedReplies;
}

export async function saveSavedReply(workspaceId: string, input: SaveSavedReplyInput): Promise<SavedReply[]> {
  await wait(400);
  await requireManager(workspaceId);
  const title = input.title.trim();
  const body = input.body.trim();
  if (title.length < 2 || title.length > 60) throw fieldError("title", "Use 2 to 60 characters.");
  if (!body || body.length > 2000) throw fieldError("body", "Write the message (up to 2000 characters).");
  const cfg = readConfig(workspaceId);
  const existing = input.id ? cfg.savedReplies.find((r) => r.id === input.id) : undefined;
  if (input.id && !existing) throw new ApiError("Saved reply not found.", { status: 404 });
  if (existing) Object.assign(existing, { title, body });
  else cfg.savedReplies.push({ id: crypto.randomUUID(), title, body });
  writeConfig(workspaceId, cfg);
  return cfg.savedReplies;
}

export async function deleteSavedReply(workspaceId: string, id: string): Promise<SavedReply[]> {
  await wait(300);
  await requireManager(workspaceId);
  const cfg = readConfig(workspaceId);
  cfg.savedReplies = cfg.savedReplies.filter((r) => r.id !== id);
  writeConfig(workspaceId, cfg);
  return cfg.savedReplies;
}

// ---- Dashboard -----------------------------------------------------------------------

const PERIOD_DAYS: Record<DashboardPeriod, number> = { "1d": 1, "7d": 7, "30d": 30 };

/**
 * Deadlines are counted in plain elapsed time here. The real backend also applies working hours
 * and pauses the clock while a ticket waits for the customer.
 */
export async function getDashboard(workspaceId: string, period: DashboardPeriod, filters: DashboardFilters = {}): Promise<Dashboard> {
  await wait(400);
  await requireManager(workspaceId);
  runDeadlineAlerts(workspaceId);
  const cfg = readConfig(workspaceId);
  const db = readDb();
  const now = Date.now();
  const since = now - PERIOD_DAYS[period] * 86_400_000;
  const teamOfCategory = (categoryId: string | null) => cfg.categories.find((c) => c.id === categoryId)?.teamId ?? null;
  const tickets = db.tickets
    .filter((t) => t.workspaceId === workspaceId)
    .filter((t) => !filters.teamId || teamOfCategory(t.categoryId) === filters.teamId)
    .filter((t) => !filters.agentId || t.assigneeId === filters.agentId);
  const priorityOf = (t: (typeof tickets)[number]): Priority =>
    (t.priority ?? (t.requestedUrgency as Priority | null) ?? "MEDIUM") as Priority;
  const firstStaffReply = (id: string) =>
    db.messages
      .filter((m) => m.ticketId === id && m.isStaff && m.visibility !== "INTERNAL")
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];

  const isOpen = (s: string) => s !== "RESOLVED" && s !== "CLOSED";
  const open = tickets.filter((t) => isOpen(t.status));

  const atRisk: Dashboard["atRisk"] = [];
  let overdueFirst = 0;
  let overdueResolve = 0;
  for (const t of open) {
    const times = cfg.deadlines.byPriority[priorityOf(t)];
    const created = new Date(t.createdAt).getTime();
    const firstDue = created + times.firstReplyMinutes * 60_000;
    const resolveDue = created + times.resolveMinutes * 60_000;
    const assignee = t.assigneeId ? (findMockUserById(t.assigneeId)?.name ?? null) : null;
    const base = { id: t.id, ref: t.ref, subject: t.subject, assignee };
    if (!firstStaffReply(t.id)) {
      const overdue = now > firstDue;
      if (overdue) overdueFirst++;
      if (overdue || firstDue - now < warnMinutesOf(times, times.firstReplyMinutes) * 60_000) {
        atRisk.push({ ...base, kind: "FIRST_REPLY", dueAt: new Date(firstDue).toISOString(), overdue });
      }
    }
    // The clock for resolution is paused while the ticket waits for the customer.
    if (!(cfg.deadlines.pauseWhileWaiting && t.status === "WAITING_FOR_CUSTOMER")) {
      const overdue = now > resolveDue;
      if (overdue) overdueResolve++;
      if (overdue || resolveDue - now < warnMinutesOf(times, times.resolveMinutes) * 60_000) {
        atRisk.push({ ...base, kind: "RESOLUTION", dueAt: new Date(resolveDue).toISOString(), overdue });
      }
    }
  }
  atRisk.sort((a, b) => Number(b.overdue) - Number(a.overdue) || a.dueAt.localeCompare(b.dueAt));

  const inPeriod = tickets.filter((t) => new Date(t.createdAt).getTime() >= since);
  const replied = inPeriod.flatMap((t) => {
    const reply = firstStaffReply(t.id);
    if (!reply) return [];
    const due = new Date(t.createdAt).getTime() + cfg.deadlines.byPriority[priorityOf(t)].firstReplyMinutes * 60_000;
    return [new Date(reply.createdAt).getTime() <= due];
  });
  const resolved = tickets.filter(
    (t) => (t.status === "RESOLVED" || t.status === "CLOSED") && new Date(t.lastActivityAt).getTime() >= since,
  );
  const staff = getStaffMembers(workspaceId);
  const rated = tickets.flatMap((t) =>
    t.rating && new Date(t.rating.ratedAt).getTime() >= since ? [t.rating.stars] : [],
  );

  return {
    period,
    averageRating: rated.length ? Math.round((rated.reduce((a, b) => a + b, 0) / rated.length) * 10) / 10 : null,
    ratingCount: rated.length,
    created: inPeriod.length,
    backlog: open.filter((t) => new Date(t.createdAt).getTime() < since).length,
    open: open.length,
    unassigned: open.filter((t) => !t.assigneeId).length,
    overdueFirstReply: overdueFirst,
    overdueResolution: overdueResolve,
    firstReplyOnTime: replied.length ? Math.round((replied.filter(Boolean).length / replied.length) * 100) : null,
    averageResolutionMinutes: resolved.length
      ? Math.round(
          resolved.reduce((sum, t) => sum + (new Date(t.lastActivityAt).getTime() - new Date(t.createdAt).getTime()), 0) /
            resolved.length /
            60_000,
        )
      : null,
    workload: [
      ...staff.map((m) => ({ name: m.name, open: open.filter((t) => t.assigneeId === m.id).length })),
      { name: "Unassigned", open: open.filter((t) => !t.assigneeId).length },
    ],
    byStatus: STATUS_ORDER.map((s) => ({ status: STAFF_STATUS_LABEL[s], count: tickets.filter((t) => t.status === s).length })),
    atRisk: atRisk.slice(0, 8),
  };
}

// ---- Invitations (anyone with the link) ----------------------------------------------

export async function getInvitation(token: string): Promise<Invitation> {
  await wait(300);
  return getInvitationByToken(token);
}

export async function acceptInvitation(token: string): Promise<Invitation> {
  await wait(500);
  const user = await getCurrentUser();
  if (!user) throw new ApiError("Sign in first to accept the invitation.", { status: 401 });
  return acceptInvitationByToken(token, user);
}