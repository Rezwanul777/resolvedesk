/**
 * MOCK WORKSPACE API (frontend only). Workspace data is stored in localStorage.
 * Switched on by NEXT_PUBLIC_USE_MOCK_API (see src/lib/workspaces-api.ts).
 */
import { ApiError } from "@/lib/api-client";
import { findMockUserByEmail } from "@/lib/auth-mock";
import type { User } from "@/types/auth";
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
  ],
};

function readDb(): Db {
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw) as Db;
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

function makeWorkspace(input: CreateWorkspaceInput): Workspace {
  return {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    slug: input.slug,
    timeZone: input.timeZone,
    portalEnabled: true,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
  };
}

/** GET /workspaces/mine */
export async function getMyWorkspaces(currentUser: User | null | undefined): Promise<Membership[]> {
  await wait(300);
  const user = requireUser(currentUser);
  const db = readDb();
  const mine = db.members.filter(
    (m) => m.userId === user.id || (m.invitedEmail && m.invitedEmail === user.email),
  );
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
  const workspace = makeWorkspace(input);
  db.workspaces.push(workspace);
  db.members.push({
    workspaceId: workspace.id,
    userId: user.id,
    invitedEmail: null,
    roles: ["MANAGER"],
  });
  writeDb(db);
  return workspace;
}

/** GET /public/workspaces/:slug  (no sign-in needed) */
export async function getPublicWorkspace(slug: string): Promise<PublicWorkspace> {
  await wait(300);
  const found = readDb().workspaces.find((w) => w.slug === slug);
  if (!found || !found.portalEnabled || found.status !== "ACTIVE") {
    throw new ApiError("Business not found.", { status: 404, code: "WORKSPACE_NOT_FOUND" });
  }
  return { name: found.name, slug: found.slug };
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
  requireAdmin(currentUser);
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
  return workspace;
}

/** PATCH /admin/workspaces/:id/status */
export async function setWorkspaceStatus(
  id: string,
  status: WorkspaceStatus,
  currentUser: User | null | undefined,
): Promise<Workspace> {
  await wait(400);
  requireAdmin(currentUser);
  const db = readDb();
  const workspace = db.workspaces.find((w) => w.id === id);
  if (!workspace) throw new ApiError("Business not found.", { status: 404 });
  workspace.status = status;
  writeDb(db);
  return workspace;
}