"use client";

import { useRequireUser } from "@/hooks/use-require-user";
import { useMyWorkspaces, usePublicWorkspace } from "@/hooks/use-workspaces";

/**
 * What every support-team screen under /b/<slug>/agent needs: the signed-in person, the business,
 * and whether this person is an agent or manager of it. The super admin is not, on purpose.
 */
export function useStaffBusiness(slug: string) {
  const { user, isPending } = useRequireUser();
  const business = usePublicWorkspace(slug);
  const mine = useMyWorkspaces(!!user);
  const roles = mine.data?.find((m) => m.workspace.slug === slug)?.roles ?? [];
  return {
    user,
    business,
    roles,
    isStaff: roles.includes("AGENT") || roles.includes("MANAGER"),
    loading: isPending || !user || business.isPending || mine.isPending,
  };
}