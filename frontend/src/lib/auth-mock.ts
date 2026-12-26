/**
 * MOCK AUTH API (frontend only).
 *
 * Everything here runs in the browser and stores data in localStorage so the
 * screens work without a backend. It is NOT secure: passwords are stored in
 * plain text. Never use a real password with it. It is switched on by
 * NEXT_PUBLIC_USE_MOCK_AUTH (see src/lib/auth-api.ts).
 */
import { recordAudit } from "@/lib/audit-store";
import { ApiError } from "@/lib/api-client";
import type { SignInInput, SignUpInput, User, VerifyEmailInput } from "@/types/auth";

type StoredUser = User & { password: string };

const USERS_KEY = "resolvedesk.users";
const SESSION_KEY = "resolvedesk.session";
const PENDING_KEY = "resolvedesk.pending";

/** In demo mode every verification code is this. The real backend emails a random one. */
export const DEMO_OTP = "123456";

// A demo customer so the sign-in screen works straight away.
const DEMO_USER: StoredUser = {
  id: "demo-maya",
  name: "Maya R.",
  email: "maya@example.com",
  password: "password123",
  role: "CUSTOMER",
  emailVerified: true,
};

// A demo business owner (Manager of the demo business "Northwind Store").
const DEMO_MANAGER: StoredUser = {
  id: "demo-sam",
  name: "Sam Okafor",
  email: "sam@example.com",
  password: "password123",
  role: "CUSTOMER",
  emailVerified: true,
};

// ResolveDesk's own super admin.
const DEMO_ADMIN: StoredUser = {
  id: "demo-admin",
  name: "Platform Admin",
  email: "admin@resolvedesk.test",
  password: "password123",
  role: "ADMIN",
  emailVerified: true,
};

// A support agent of the demo business.
const DEMO_AGENT: StoredUser = {
  id: "demo-priya",
  name: "Priya Nair",
  email: "priya@example.com",
  password: "password123",
  role: "AGENT",
  emailVerified: true,
};

// Two more customers, so the agent inbox has different requesters.
const DEMO_OMAR: StoredUser = {
  id: "demo-omar",
  name: "Omar K.",
  email: "omar@example.com",
  password: "password123",
  role: "CUSTOMER",
  emailVerified: true,
};
const DEMO_LINA: StoredUser = {
  id: "demo-lina",
  name: "Lina S.",
  email: "lina@example.com",
  password: "password123",
  role: "CUSTOMER",
  emailVerified: true,
};

const DEMO_USERS = [DEMO_USER, DEMO_MANAGER, DEMO_ADMIN, DEMO_AGENT, DEMO_OMAR, DEMO_LINA];

export const DEMO_CREDENTIALS = {
  email: DEMO_USER.email,
  password: DEMO_USER.password,
};
export const DEMO_MANAGER_CREDENTIALS = {
  email: DEMO_MANAGER.email,
  password: DEMO_MANAGER.password,
};
export const DEMO_AGENT_CREDENTIALS = {
  email: DEMO_AGENT.email,
  password: DEMO_AGENT.password,
};
export const DEMO_ADMIN_CREDENTIALS = {
  email: DEMO_ADMIN.email,
  password: DEMO_ADMIN.password,
};

const wait = (ms = 700) => new Promise((resolve) => setTimeout(resolve, ms));

function readUsers(): StoredUser[] {
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    const users: StoredUser[] = raw ? JSON.parse(raw) : [];
    const missing = DEMO_USERS.filter((d) => !users.some((u) => u.email === d.email));
    return [...missing, ...users];
  } catch {
    return [...DEMO_USERS];
  }
}

/** Used by the other mock files to look people up by email. */
export function findMockUserByEmail(email: string): User | null {
  const found = readUsers().find((u) => u.email === email.trim().toLowerCase());
  return found ? toUser(found) : null;
}

/** Used by the other mock files to look people up by id. */
export function findMockUserById(id: string): User | null {
  const found = readUsers().find((u) => u.id === id);
  return found ? toUser(found) : null;
}

function toUser(stored: StoredUser): User {
  const { password, ...user } = stored;
  void password;
  return user;
}

export async function getCurrentUser(): Promise<User | null> {
  await wait(150);
  try {
    const email = window.localStorage.getItem(SESSION_KEY);
    if (!email) return null;
    const found = readUsers().find((u) => u.email === email);
    return found ? toUser(found) : null;
  } catch {
    return null;
  }
}

export async function signIn(input: SignInInput): Promise<User> {
  await wait();
  const email = input.email.trim().toLowerCase();
  const found = readUsers().find((u) => u.email === email);
  if (!found || found.password !== input.password) {
    throw new ApiError("Email or password is not correct.", { status: 401 });
  }
  window.localStorage.setItem(SESSION_KEY, found.email);
  return toUser(found);
}

/** Like the real API: saves the details, "emails" a code, does NOT sign the person in. */
export async function signUp(input: SignUpInput): Promise<void> {
  await wait();
  const email = input.email.trim().toLowerCase();
  if (readUsers().some((u) => u.email === email)) {
    throw new ApiError("User with this email already exists", {
      status: 409,
      fields: { email: "This email is already registered." },
    });
  }
  const pending: StoredUser = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    email,
    password: input.password,
    role: "CUSTOMER",
    emailVerified: true,
  };
  window.localStorage.setItem(PENDING_KEY, JSON.stringify(pending));
}

/** Pretends to be "Continue with Google": signs in (or creates) a demo Google account. */
export async function googleSignIn(): Promise<User> {
  await wait(900);
  const email = "gina.google@example.com";
  const users = readUsers();
  let found = users.find((u) => u.email === email);
  if (!found) {
    found = {
      id: crypto.randomUUID(),
      name: "Gina Google",
      email,
      password: "",
      role: "CUSTOMER",
      emailVerified: true,
    };
    window.localStorage.setItem(USERS_KEY, JSON.stringify([...users, found]));
  }
  window.localStorage.setItem(SESSION_KEY, found.email);
  return toUser(found);
}

/** Checks the code, creates the account and signs in, like the real backend. */
export async function verifyEmail(input: VerifyEmailInput): Promise<User> {
  await wait();
  const email = input.email.trim().toLowerCase();
  let pending: StoredUser | null = null;
  try {
    const raw = window.localStorage.getItem(PENDING_KEY);
    pending = raw ? JSON.parse(raw) : null;
  } catch {
    pending = null;
  }
  if (!pending || pending.email !== email) {
    throw new ApiError("Registration data has expired. Register again.", { status: 410 });
  }
  if (input.otp !== DEMO_OTP) {
    throw new ApiError("The verification code is invalid or expired.", { status: 400 });
  }
  window.localStorage.setItem(USERS_KEY, JSON.stringify([...readUsers(), pending]));
  window.localStorage.removeItem(PENDING_KEY);
  window.localStorage.setItem(SESSION_KEY, pending.email);
  return toUser(pending);
}

export async function forgotPassword(input: { email: string }): Promise<void> {
  await wait();
  const email = input.email.trim().toLowerCase();
  const found = readUsers().find((u) => u.email === email);
  if (!found) throw new ApiError("No account uses this email.", { status: 404 });
  if (!found.password) {
    throw new ApiError("This account uses Google. Sign in with Google instead.", { status: 400 });
  }
}

export async function resetPassword(input: {
  email: string;
  otp: string;
  newPassword: string;
}): Promise<void> {
  await wait();
  const email = input.email.trim().toLowerCase();
  if (input.otp !== DEMO_OTP) {
    throw new ApiError("The reset code is invalid or expired.", { status: 400 });
  }
  const users = readUsers();
  const index = users.findIndex((u) => u.email === email);
  if (index === -1) throw new ApiError("No account uses this email.", { status: 404 });
  users[index] = { ...users[index], password: input.newPassword };
  // Save the full list so the demo users keep their new password too.
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export async function signOut(): Promise<void> {
  await wait(250);
  window.localStorage.removeItem(SESSION_KEY);
}

/** Number of accounts (used by the platform overview, which shows counts only). */
export function countMockUsers(): number {
  return readUsers().length;
}

/** PATCH /auth/me  { name } */
export async function updateProfile(input: { name: string }): Promise<User> {
  await wait(500);
  const email = window.localStorage.getItem(SESSION_KEY);
  const users = readUsers();
  const index = users.findIndex((u) => u.email === email);
  if (index === -1) throw new ApiError("Sign in first.", { status: 401 });
  const name = input.name.trim();
  if (name.length < 2) {
    throw new ApiError("Enter your name.", { status: 400, code: "VALIDATION_ERROR", fields: { name: "Enter your name." } });
  }
  users[index] = { ...users[index], name };
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
  return toUser(users[index]);
}

/** POST /auth/change-password  { currentPassword, newPassword } */
export async function changePassword(input: { currentPassword: string; newPassword: string }): Promise<void> {
  await wait(600);
  const email = window.localStorage.getItem(SESSION_KEY);
  const users = readUsers();
  const index = users.findIndex((u) => u.email === email);
  if (index === -1) throw new ApiError("Sign in first.", { status: 401 });
  if (!users[index].password) {
    throw new ApiError("This account signs in with Google. It has no password to change.", { status: 400, code: "NO_PASSWORD" });
  }
  if (users[index].password !== input.currentPassword) {
    throw new ApiError("Your current password is not correct.", {
      status: 400,
      code: "WRONG_PASSWORD",
      fields: { currentPassword: "Your current password is not correct." },
    });
  }
  users[index] = { ...users[index], password: input.newPassword };
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// ---- Platform admins (super admin only) -----------------------------------------------

async function requireAdminUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    throw new ApiError("Forbidden. You don't have permission to access this resource.", { status: 403, code: "FORBIDDEN" });
  }
  return user;
}

/** GET /platform/admins */
export async function listPlatformAdmins(): Promise<{ id: string; name: string; email: string }[]> {
  await wait(300);
  await requireAdminUser();
  return readUsers().filter((u) => u.role === "ADMIN").map((u) => ({ id: u.id, name: u.name, email: u.email }));
}

/** POST /platform/admins { email } (the person must already have an account) */
export async function addPlatformAdmin(email: string): Promise<void> {
  await wait(500);
  const actor = await requireAdminUser();
  const users = readUsers();
  const index = users.findIndex((u) => u.email === email.trim().toLowerCase());
  if (index === -1) {
    throw new ApiError("No account uses this email. They must create an account first.", { status: 404, code: "USER_NOT_FOUND", fields: { email: "No account uses this email." } });
  }
  if (users[index].role === "ADMIN") {
    throw new ApiError("This person is already a platform admin.", { status: 409, code: "ALREADY_ADMIN", fields: { email: "Already a platform admin." } });
  }
  users[index] = { ...users[index], role: "ADMIN" };
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
  recordAudit(actor.name, "ADMIN_ADDED", users[index].email);
}

/** DELETE /platform/admins/:id  (409 LAST_ADMIN for the only one left) */
export async function removePlatformAdmin(id: string): Promise<void> {
  await wait(500);
  const actor = await requireAdminUser();
  const users = readUsers();
  const admins = users.filter((u) => u.role === "ADMIN");
  const index = users.findIndex((u) => u.id === id && u.role === "ADMIN");
  if (index === -1) throw new ApiError("Admin not found.", { status: 404, code: "NOT_FOUND" });
  if (admins.length <= 1) {
    throw new ApiError("There must be at least one platform admin.", { status: 409, code: "LAST_ADMIN" });
  }
  users[index] = { ...users[index], role: "CUSTOMER" };
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
  recordAudit(actor.name, "ADMIN_REMOVED", users[index].email);
}