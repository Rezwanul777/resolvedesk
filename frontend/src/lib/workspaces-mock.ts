/**
 * MOCK WORKSPACE API (frontend only). Workspace data is stored in localStorage.
 * Switched on by NEXT_PUBLIC_USE_MOCK_API (see src/lib/workspaces-api.ts).
 */
import { recordAudit } from "@/lib/audit-store";
import { ApiError } from "@/lib/api-client";
import { findMockUserByEmail, findMockUserById } from "@/lib/auth-mock";
import type { User } from "@/types/auth";
import type { InviteInput, Invitation, MemberRow, StaffRole } from "@/types/manager";
import type {
  AdminCreateWorkspaceInput,
  AdminWorkspace,
  CreateWorkspaceInput,
  Membership,
  PublicWorkspace,
  Workspace,
  WorkspaceRole,
  WorkspaceStatus,
} from "@/types/workspace";

type StoredMember = {
  workspaceId: string;
  /** Set when the person already has an account. */
  userId: string | null;
  /** Set when the person was invited by email and has not signed up yet. */
  invitedEmail: string | null;
  /** The secret part of the invitation link (/invite/<token>). */
  inviteToken?: string;
  roles: WorkspaceRole[];
};

type Db = { workspaces: Workspace[]; members: StoredMember[] };

const DB_KEY = "resolvedesk.workspaces";
const RESERVED = ["admin", "api", "platform", "resolvedesk", "support", "www"];
const wait = (ms = 600) => new Promise((resolve) => setTimeout(resolve, ms));

const SEED: Db = {
  workspaces: [
    {
      id: "ws-northwind",
      name: "Northwind Store",
      slug: "northwind",
      timeZone: "Asia/Dhaka",
      portalEnabled: true,
      status: "ACTIVE",
      createdAt: "2026-12-01T09:00:00.000Z",
    },
  ],
  members: [
    { workspaceId: "ws-northwind", userId: "demo-sam", invitedEmail: null, roles: ["MANAGER"] },
    { workspaceId: "ws-northwind", userId: "demo-maya", invitedEmail: null, roles: ["CUSTOMER"] },
    { workspaceId: "ws-northwind", userId: "demo-priya", invitedEmail: null, roles: ["AGENT"] },
    { workspaceId: "ws-northwind", userId: "demo-omar", invitedEmail: null, roles: ["CUSTOMER"] },
    { workspaceId: "ws-northwind", userId: "demo-lina", invitedEmail: null, roles: ["CUSTOMER"] },
  ],
};

function readDb(): Db {
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (raw) {
      const db = JSON.parse(raw) as Db;
      // Data saved by an earlier step lacks the newer demo people: add them.
      for (const seed of SEED.members) {
        if (!db.members.some((m) => m.workspaceId === seed.workspaceId && m.userId === seed.userId)) {
          db.members.push(structuredClone(seed));
        }
      }
      return db;
    }
  } catch {
    /* fall through to the seed */
  }
  return structuredClone(SEED);
}

function writeDb(db: Db) {
  window.localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function requireUser(user: User | null | undefined) {
  if (!user) throw new ApiError("You are not logged in. Please log in first.", { status: 401 });
  return user;
}

function requireAdmin(currentUser: User | null | undefined) {
  const user = requireUser(currentUser);
  if (user.role !== "ADMIN") {
    throw new ApiError("Forbidden. You don't have permission to access this resource.", {
      status: 403,
    });
  }
  return user;
}

function checkSlug(db: Db, slug: string) {
  if (RESERVED.includes(slug) || db.workspaces.some((w) => w.slug === slug)) {
    throw new ApiError("This address is already taken.", {
      status: 409,
      fields: { slug: "This address is already taken. Try another." },
    });
  }
}

function makeWorkspace(input: CreateWorkspaceInput, status: WorkspaceStatus = "ACTIVE"): Workspace {
  return {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    slug: input.slug,
    timeZone: input.timeZone,
    portalEnabled: true,
    status,
    createdAt: new Date().toISOString(),
  };
}

/** GET /workspaces/mine */
export async function getMyWorkspaces(currentUser: User | null | undefined): Promise<Membership[]> {
  await wait(300);
  const user = requireUser(currentUser);
  const db = readDb();
  // Someone invited by email who has now signed up joins the business.
  let claimed = false;
  for (const m of db.members) {
    // Invitations that carry a link (/invite/<token>) are accepted on purpose, on that page.
    if (!m.userId && !m.inviteToken && m.invitedEmail === user.email) {
      m.userId = user.id;
      m.invitedEmail = null;
      delete m.inviteToken;
      claimed = true;
    }
  }
  if (claimed) writeDb(db);
  const mine = db.members.filter((m) => m.userId === user.id);
  return mine.flatMap((m) => {
    const workspace = db.workspaces.find((w) => w.id === m.workspaceId);
    return workspace ? [{ workspace, roles: m.roles }] : [];
  });
}

/** GET /workspaces/slug-available?slug=... */
export async function isSlugAvailable(slug: string): Promise<boolean> {
  await wait(250);
  const db = readDb();
  return !RESERVED.includes(slug) && !db.workspaces.some((w) => w.slug === slug);
}

/** POST /workspaces  (the caller becomes the Manager) */
export async function createWorkspace(
  input: CreateWorkspaceInput,
  currentUser: User | null | undefined,
): Promise<Workspace> {
  await wait();
  const user = requireUser(currentUser);
  const db = readDb();
  checkSlug(db, input.slug);
  // Self-service businesses wait for the one-time setup fee. (The super admin creates them for free.)
  const workspace = makeWorkspace(input, "PENDING_PAYMENT");
  db.workspaces.push(workspace);
  db.members.push({
    workspaceId: workspace.id,
    userId: user.id,
    invitedEmail: null,
    roles: ["MANAGER"],
  });
  writeDb(db);
  recordAudit(user.name, "BUSINESS_CREATED", `${workspace.name} (/b/${workspace.slug})`);
  return workspace;
}

/** GET /public/workspaces/:slug  (no sign-in needed) */
export async function getPublicWorkspace(slug: string): Promise<PublicWorkspace> {
  await wait(300);
  const found = readDb().workspaces.find((w) => w.slug === slug);
  if (!found || !found.portalEnabled || found.status !== "ACTIVE") {
    throw new ApiError("Business not found.", { status: 404, code: "WORKSPACE_NOT_FOUND" });
  }
  return { id: found.id, name: found.name, slug: found.slug };
}

/** GET /admin/workspaces  (super admin only) */
export async function getAdminWorkspaces(
  currentUser: User | null | undefined,
): Promise<AdminWorkspace[]> {
  await wait(300);
  requireAdmin(currentUser);
  const db = readDb();
  return db.workspaces
    .map((workspace) => {
      const manager = db.members.find(
        (m) => m.workspaceId === workspace.id && m.roles.includes("MANAGER"),
      );
      const email = manager?.invitedEmail ?? null;
      const person = manager?.userId ? findUserById(manager.userId) : null;
      return {
        ...workspace,
        managerName: person?.name ?? null,
        managerEmail: person?.email ?? email,
        managerPending: !!manager && !manager.userId,
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function findUserById(id: string) {
  // The demo and signed-up users all live in auth-mock's storage.
  try {
    const raw = window.localStorage.getItem("resolvedesk.users");
    const users: { id: string; name: string; email: string }[] = raw ? JSON.parse(raw) : [];
    const known = users.find((u) => u.id === id);
    if (known) return known;
  } catch {
    /* ignore */
  }
  const demo: Record<string, { name: string; email: string }> = {
    "demo-sam": { name: "Sam Okafor", email: "sam@example.com" },
    "demo-maya": { name: "Maya R.", email: "maya@example.com" },
  };
  return demo[id] ? { id, ...demo[id] } : null;
}

/** POST /admin/workspaces  (super admin chooses the Manager by email) */
export async function adminCreateWorkspace(
  input: AdminCreateWorkspaceInput,
  currentUser: User | null | undefined,
): Promise<Workspace> {
  await wait();
  const admin = requireAdmin(currentUser);
  const db = readDb();
  checkSlug(db, input.slug);
  const email = input.managerEmail.trim().toLowerCase();
  const manager = findMockUserByEmail(email);
  const workspace = makeWorkspace(input);
  db.workspaces.push(workspace);
  db.members.push({
    workspaceId: workspace.id,
    userId: manager?.id ?? null,
    // No account yet: the real backend sends an invitation email instead.
    invitedEmail: manager ? null : email,
    roles: ["MANAGER"],
  });
  writeDb(db);
  recordAudit(admin.name, "BUSINESS_CREATED", `${workspace.name} (/b/${workspace.slug})`);
  return workspace;
}

/** PATCH /admin/workspaces/:id/status */
export async function setWorkspaceStatus(
  id: string,
  status: WorkspaceStatus,
  currentUser: User | null | undefined,
): Promise<Workspace> {
  await wait(400);
  const admin = requireAdmin(currentUser);
  const db = readDb();
  const workspace = db.workspaces.find((w) => w.id === id);
  if (!workspace) throw new ApiError("Business not found.", { status: 404 });
  if (workspace.status === "PENDING_PAYMENT") {
    throw new ApiError("This business has not paid its setup fee yet.", { status: 409, code: "PAYMENT_REQUIRED" });
  }
  workspace.status = status;
  writeDb(db);
  recordAudit(admin.name, status === "SUSPENDED" ? "BUSINESS_PAUSED" : "BUSINESS_RESUMED", `${workspace.name} (/b/${workspace.slug})`);
  return workspace;
}

/** Used by tickets-mock.ts: look a business up by id. */
export function findWorkspaceById(id: string): Workspace | null {
  return readDb().workspaces.find((w) => w.id === id) ?? null;
}

/**
 * Used by tickets-mock.ts. The real backend does this on sign-up through a business
 * link or on the first request: a person who asks a business for help becomes its Customer.
 */
export function ensureCustomerMembership(workspaceId: string, userId: string) {
  const db = readDb();
  if (db.members.some((m) => m.workspaceId === workspaceId && m.userId === userId)) return;
  db.members.push({ workspaceId, userId, invitedEmail: null, roles: ["CUSTOMER"] });
  writeDb(db);
}

export type StaffMember = { id: string; name: string; roles: WorkspaceRole[] };

/** The people who can work tickets in a business (agents and managers). */
export function getStaffMembers(workspaceId: string): StaffMember[] {
  return readDb().members.flatMap((m) => {
    if (m.workspaceId !== workspaceId || !m.userId) return [];
    if (!m.roles.includes("AGENT") && !m.roles.includes("MANAGER")) return [];
    const user = findMockUserById(m.userId);
    return user ? [{ id: user.id, name: user.name, roles: m.roles }] : [];
  });
}

/** True when the person is an agent or manager of the business. */
export function isStaffOf(workspaceId: string, userId: string): boolean {
  return getStaffMembers(workspaceId).some((m) => m.id === userId);
}

// ---- Manager: members, invitations and business settings ------------------------------

/** True when the person is a Manager of the business. */
export function isManagerOf(workspaceId: string, userId: string): boolean {
  return readDb().members.some(
    (m) => m.workspaceId === workspaceId && m.userId === userId && m.roles.includes("MANAGER"),
  );
}

const STAFF_ROLES: WorkspaceRole[] = ["AGENT", "MANAGER"];
const staffRoleOf = (roles: WorkspaceRole[]): StaffRole | null =>
  roles.includes("MANAGER") ? "MANAGER" : roles.includes("AGENT") ? "AGENT" : null;
const memberId = (m: StoredMember) => m.userId ?? `invite:${m.invitedEmail}`;
const sameMember = (m: StoredMember, workspaceId: string, id: string) =>
  m.workspaceId === workspaceId && memberId(m) === id;

function toRow(m: StoredMember): MemberRow | null {
  const role = staffRoleOf(m.roles);
  if (!role) return null;
  const user = m.userId ? findMockUserById(m.userId) : null;
  return {
    id: memberId(m),
    name: user?.name ?? null,
    email: user?.email ?? m.invitedEmail ?? "",
    role,
    status: m.userId ? "ACTIVE" : "INVITED",
    inviteLink: !m.userId && m.inviteToken ? `/invite/${m.inviteToken}` : undefined,
  };
}

/** GET /workspaces/:wid/members  (staff and pending invitations; customers are not listed) */
export function listStaffRows(workspaceId: string): MemberRow[] {
  return readDb()
    .members.filter((m) => m.workspaceId === workspaceId)
    .flatMap((m) => {
      const row = toRow(m);
      return row ? [row] : [];
    });
}

function countManagers(db: Db, workspaceId: string) {
  return db.members.filter((m) => m.workspaceId === workspaceId && m.roles.includes("MANAGER")).length;
}

/** POST /workspaces/:wid/members/invite */
export function inviteStaff(workspaceId: string, input: InviteInput): MemberRow {
  const db = readDb();
  const email = input.email.trim().toLowerCase();
  const user = findMockUserByEmail(email);
  const existing = db.members.find(
    (m) => m.workspaceId === workspaceId && (user ? m.userId === user.id : m.invitedEmail === email),
  );
  if (existing && staffRoleOf(existing.roles)) {
    throw new ApiError("This person is already on the team.", {
      status: 409,
      fields: { email: "This person is already on the team." },
    });
  }
  let member = existing;
  if (!member) {
    member = {
      workspaceId,
      userId: user?.id ?? null,
      invitedEmail: user ? null : email,
      // Only people without an account need the link.
      inviteToken: user ? undefined : crypto.randomUUID().replace(/-/g, "").slice(0, 24),
      roles: [],
    };
    db.members.push(member);
  }
  member.roles = [...member.roles.filter((r) => !STAFF_ROLES.includes(r)), input.role];
  writeDb(db);
  return toRow(member)!;
}

/** PATCH /workspaces/:wid/members/:id  { role } */
export function setStaffRole(workspaceId: string, id: string, role: StaffRole): MemberRow {
  const db = readDb();
  const member = db.members.find((m) => sameMember(m, workspaceId, id));
  if (!member || !staffRoleOf(member.roles)) throw new ApiError("Member not found.", { status: 404 });
  if (member.roles.includes("MANAGER") && role !== "MANAGER" && countManagers(db, workspaceId) <= 1) {
    throw new ApiError("A business needs at least one Manager. Make someone else a Manager first.", {
      status: 409,
      code: "LAST_MANAGER",
    });
  }
  member.roles = [...member.roles.filter((r) => !STAFF_ROLES.includes(r)), role];
  writeDb(db);
  return toRow(member)!;
}

/** DELETE /workspaces/:wid/members/:id  (removes the staff role, keeps the person as a customer) */
export function removeStaff(workspaceId: string, id: string): void {
  const db = readDb();
  const member = db.members.find((m) => sameMember(m, workspaceId, id));
  if (!member || !staffRoleOf(member.roles)) throw new ApiError("Member not found.", { status: 404 });
  if (member.roles.includes("MANAGER") && countManagers(db, workspaceId) <= 1) {
    throw new ApiError("A business needs at least one Manager. Make someone else a Manager first.", {
      status: 409,
      code: "LAST_MANAGER",
    });
  }
  member.roles = member.roles.filter((r) => !STAFF_ROLES.includes(r));
  if (member.roles.length === 0 && !member.userId) {
    db.members = db.members.filter((m) => m !== member);
  } else if (member.roles.length === 0) {
    member.roles = ["CUSTOMER"];
  }
  writeDb(db);
}

/** POST /workspaces/:wid/members/:id/resend-invite */
export function resendInvite(workspaceId: string, id: string): MemberRow {
  const member = readDb().members.find((m) => sameMember(m, workspaceId, id));
  const row = member ? toRow(member) : null;
  if (!row || row.status !== "INVITED") throw new ApiError("There is no pending invitation.", { status: 404 });
  return row;
}

/** GET /invitations/:token  (anyone with the link) */
export function getInvitationByToken(token: string): Invitation {
  const db = readDb();
  const member = db.members.find((m) => m.inviteToken === token && !m.userId);
  const workspace = member && db.workspaces.find((w) => w.id === member.workspaceId);
  const role = member && staffRoleOf(member.roles);
  if (!member || !workspace || !role) {
    throw new ApiError("This invitation link is not valid any more.", { status: 404, code: "INVITATION_NOT_FOUND" });
  }
  return { workspaceName: workspace.name, workspaceSlug: workspace.slug, role, email: member.invitedEmail ?? "" };
}

/** POST /invitations/:token/accept  (must be signed in with the invited email) */
export function acceptInvitationByToken(token: string, user: { id: string; email: string }): Invitation {
  const invitation = getInvitationByToken(token);
  if (invitation.email !== user.email) {
    throw new ApiError(`This invitation was sent to ${invitation.email}. Sign in with that email to accept it.`, {
      status: 403,
      code: "INVITATION_EMAIL_MISMATCH",
    });
  }
  const db = readDb();
  const member = db.members.find((m) => m.inviteToken === token)!;
  member.userId = user.id;
  member.invitedEmail = null;
  delete member.inviteToken;
  writeDb(db);
  return invitation;
}

/** PATCH /workspaces/:wid  (name, time zone, portal switch) */
export function updateWorkspaceFields(
  workspaceId: string,
  patch: Partial<Pick<Workspace, "name" | "timeZone" | "portalEnabled">>,
): Workspace {
  const db = readDb();
  const workspace = db.workspaces.find((w) => w.id === workspaceId);
  if (!workspace) throw new ApiError("Business not found.", { status: 404 });
  if (patch.name !== undefined) workspace.name = patch.name.trim();
  if (patch.timeZone !== undefined) workspace.timeZone = patch.timeZone;
  if (patch.portalEnabled !== undefined) workspace.portalEnabled = patch.portalEnabled;
  writeDb(db);
  return workspace;
}

/** Called by the payments mock when bKash says the fee is paid. The real backend does this itself. */
export function activateWorkspaceAfterPayment(workspaceId: string, payerName: string) {
  const db = readDb();
  const workspace = db.workspaces.find((w) => w.id === workspaceId);
  if (!workspace || workspace.status !== "PENDING_PAYMENT") return;
  workspace.status = "ACTIVE";
  writeDb(db);
  recordAudit(payerName, "BUSINESS_PAID", `${workspace.name} (/b/${workspace.slug})`);
}