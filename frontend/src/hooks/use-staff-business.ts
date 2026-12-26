"use client";

import { useRequireUser } from "@/hooks/use-require-user";
import { useMyWorkspaces, usePublicWorkspace } from "@/hooks/use-workspaces";
import type { PublicWorkspace } from "@/types/workspace";

/**
 * What every support-team and manager screen under /b/<slug>/... needs: the signed-in person, the
 * business, and what the person is in it. The super admin is not staff, on purpose.
 *
 * The business comes from the person's own memberships first, so the team keeps working (and a
 * Manager can switch the portal back on) while the customer portal is switched off.
 */
export function useStaffBusiness(slug: string) {
  const { user, isPending } = useRequireUser();
  const publicBusiness = usePublicWorkspace(slug);
  const mine = useMyWorkspaces(!!user);
  const membership = mine.data?.find((m) => m.workspace.slug === slug);
  const roles = membership?.roles ?? [];
  const fromMembership: PublicWorkspace | undefined = membership
    ? { id: membership.workspace.id, name: membership.workspace.name, slug: membership.workspace.slug, status: membership.workspace.status }
    : undefined;
  const data = fromMembership ?? publicBusiness.data;

  return {
    user,
    business: { data, isError: !data && publicBusiness.isError, error: publicBusiness.error },
    roles,
    isStaff: roles.includes("AGENT") || roles.includes("MANAGER"),
    isManager: roles.includes("MANAGER"),
    loading: isPending || !user || mine.isPending || (!fromMembership && publicBusiness.isPending),
  };
}
