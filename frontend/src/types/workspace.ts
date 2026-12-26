/**
 * A "workspace" is the backend's word for a business that uses ResolveDesk.
 * The screens say "business".
 */

/** The three roles a person can have inside one business. */
export type WorkspaceRole = "CUSTOMER" | "AGENT" | "MANAGER";

/** PENDING_PAYMENT: created by its owner, the one-time setup fee is not paid yet. */
export type WorkspaceStatus = "ACTIVE" | "SUSPENDED" | "PENDING_PAYMENT";

export type Workspace = {
  id: string;
  name: string;
  /** The business's address name, used in /b/<slug>. */
  slug: string;
  timeZone: string;
  portalEnabled: boolean;
  status: WorkspaceStatus;
  createdAt: string;
};

/** One row of "my businesses": the business and what I am in it. */
export type Membership = {
  workspace: Workspace;
  roles: WorkspaceRole[];
};

/** What anyone may see about a business without signing in. */
export type PublicWorkspace = {
  /** Needed by the customer screens, which call routes under /workspaces/{id}. */
  id: string;
  name: string;
  slug: string;
  /** Only known for people who belong to the business. */
  status?: WorkspaceStatus;
};

/** A row in the super admin's list. */
export type AdminWorkspace = Workspace & {
  managerName: string | null;
  managerEmail: string | null;
  /** True while the manager has been invited but has not accepted yet. */
  managerPending: boolean;
};

export type CreateWorkspaceInput = {
  name: string;
  slug: string;
  timeZone: string;
};

/** The super admin also chooses who manages the new business. */
export type AdminCreateWorkspaceInput = CreateWorkspaceInput & {
  managerEmail: string;
};

/** Same rules as the backend should use: 3-30 letters, digits and single hyphens. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SLUG_MIN = 3;
export const SLUG_MAX = 30;

/** Turns "Northwind Store!" into "northwind-store". */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, "");
}
