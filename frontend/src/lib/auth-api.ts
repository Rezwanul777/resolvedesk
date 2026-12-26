import { isUnauthorized, request } from "@/lib/api-client";
import * as mock from "@/lib/auth-mock";
import type { SignInInput, SignUpInput, User, VerifyEmailInput } from "@/types/auth";

/**
 * Authentication uses the backend by default. Set NEXT_PUBLIC_USE_MOCK_AUTH
 * to "true" to use the browser-only demo auth instead.
 */
export const USE_MOCK_AUTH = process.env.NEXT_PUBLIC_USE_MOCK_AUTH === "true";
export const USE_MOCK_API = process.env.NEXT_PUBLIC_USE_MOCK_API !== "false";
export const DEMO_CREDENTIALS = mock.DEMO_CREDENTIALS;
export const DEMO_MANAGER_CREDENTIALS = mock.DEMO_MANAGER_CREDENTIALS;
export const DEMO_AGENT_CREDENTIALS = mock.DEMO_AGENT_CREDENTIALS;
export const DEMO_ADMIN_CREDENTIALS = mock.DEMO_ADMIN_CREDENTIALS;
export const DEMO_OTP = mock.DEMO_OTP;

/**
 * Backend routes (paths are relative to /api/v1). The session lives in HttpOnly
 * cookies (accessToken, refreshToken) that the backend sets.
 *
 *   GET  /auth/me            -> { data: user }                        401 if signed out
 *   POST /auth/login         -> { data: { accessToken, refreshToken }, user }
 *   POST /auth/register      -> 201, emails a 6-digit code (no sign-in yet)
 *   POST /auth/verify-email  -> { data: { user, ... } } and signs the person in
 *   POST /auth/google        -> body { idToken } from the Google button, signs in
 *   POST /auth/forgot-password -> body { email }, emails a 6-digit code
 *   POST /auth/reset-password  -> body { email, otp, newPassword }
 *   POST /auth/logout        -> clears the cookies (the backend must add this)
 */
export async function getCurrentUser(): Promise<User | null> {
  if (USE_MOCK_AUTH) return mock.getCurrentUser();
  try {
    return await request<User>("/auth/me");
  } catch (error) {
    if (isUnauthorized(error)) return null;
    throw error;
  }
}

export async function signIn(input: SignInInput): Promise<User> {
  if (USE_MOCK_AUTH) return mock.signIn(input);
  await request("/auth/login", { method: "POST", body: input });
  // Login sets the cookies. /auth/me is the one place that returns the user.
  return request<User>("/auth/me");
}

export async function signUp(input: SignUpInput): Promise<void> {
  if (USE_MOCK_AUTH) return mock.signUp(input);
  await request("/auth/register", { method: "POST", body: input });
}

/** Confirms the 6-digit code from the email. The backend signs the person in. */
export async function verifyEmail(input: VerifyEmailInput): Promise<User> {
  if (USE_MOCK_AUTH) return mock.verifyEmail(input);
  await request("/auth/verify-email", { method: "POST", body: input });
  return request<User>("/auth/me");
}

/**
 * "Continue with Google".
 *   Demo mode: signs in a fake Google account (no token needed).
 *   Real mode: `idToken` comes from the Google button (Google Identity Services).
 */
export async function googleSignIn(idToken?: string): Promise<User> {
  if (USE_MOCK_AUTH) return mock.googleSignIn();
  if (!idToken) throw new Error("Google did not return a sign-in token.");
  await request("/auth/google", { method: "POST", body: { idToken } });
  return request<User>("/auth/me");
}

/** Emails a 6-digit reset code. The backend answers the same way for unknown emails. */
export async function forgotPassword(input: { email: string }): Promise<void> {
  if (USE_MOCK_AUTH) return mock.forgotPassword(input);
  await request("/auth/forgot-password", { method: "POST", body: input });
}

export async function resetPassword(input: {
  email: string;
  otp: string;
  newPassword: string;
}): Promise<void> {
  if (USE_MOCK_AUTH) return mock.resetPassword(input);
  await request("/auth/reset-password", { method: "POST", body: input });
}

export async function signOut(): Promise<void> {
  if (USE_MOCK_AUTH) return mock.signOut();
  await request("/auth/logout", { method: "POST" });
}

/** ASSUMED: PATCH /auth/me { name }. Email and role cannot be changed here. */
export async function updateProfile(input: { name: string }): Promise<User> {
  if (USE_MOCK_API) return mock.updateProfile(input);
  return request<User>("/auth/me", { method: "PATCH", body: input });
}

/**
 * ASSUMED: POST /auth/change-password { currentPassword, newPassword }. 400 with fields.currentPassword when
 * wrong. Same password rules as sign-up. The backend should end the person's other sessions afterwards.
 */
export async function changePassword(input: { currentPassword: string; newPassword: string }): Promise<void> {
  if (USE_MOCK_API) return mock.changePassword(input);
  await request("/auth/change-password", { method: "POST", body: input });
}