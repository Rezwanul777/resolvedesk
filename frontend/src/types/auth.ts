/**
 * Global role stored on the user (backend `Role` enum).
 *   CUSTOMER / AGENT / MANAGER  the three roles for businesses that use ResolveDesk
 *   ADMIN                       ResolveDesk's own super admin (platform level)
 */
export type Role = "CUSTOMER" | "AGENT" | "MANAGER" | "WORKSPACE_ADMIN" | "ADMIN";

/** What GET /auth/me returns (the backend leaves the password out). */
export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status?: "ACTIVE" | "BLOCKED" | "DELETED";
  emailVerified?: boolean;
  imageUrl?: string;
};

/** ResolveDesk's own platform admin. Not a role inside any business. */
export const isSuperAdmin = (user: User | null | undefined) => user?.role === "ADMIN";

export type SignInInput = { email: string; password: string };
/** Backend rules: name 4-20 characters, password 8-20 with upper, lower, number and !@#$%^&*. */
export type SignUpInput = { name: string; email: string; password: string };
export type VerifyEmailInput = { email: string; otp: string };
