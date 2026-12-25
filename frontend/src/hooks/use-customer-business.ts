"use client";

import { useRequireUser } from "@/hooks/use-require-user";
import { usePublicWorkspace } from "@/hooks/use-workspaces";

/**
 * What every customer screen under /b/<slug> needs: the signed-in person and the business.
 * Signed-out visitors are sent to /sign-in and come back here afterwards.
 */
export function useCustomerBusiness(slug: string) {
  const { user, isPending } = useRequireUser();
  const business = usePublicWorkspace(slug);
  return {
    user,
    business,
    loading: isPending || !user || business.isPending,
  };
}