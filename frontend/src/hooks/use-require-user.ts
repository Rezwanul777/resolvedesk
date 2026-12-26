"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useCurrentUser } from "@/hooks/use-auth";
import type { Role } from "@/types/auth";

/**
 * Use at the top of a page that needs a signed-in person.
 * Sends signed-out visitors to /sign-in (and back here afterwards). Pass a role to also require it.
 *   const { user, isPending, allowed } = useRequireUser("ADMIN");
 */
export function useRequireUser(role?: Role) {
  const router = useRouter();
  const { data: user, isPending, isError, error } = useCurrentUser();

  useEffect(() => {
    if (!isPending && !user) {
      // Remember where the person was going so sign-in can bring them back.
      const here = window.location.pathname + window.location.search;
      router.replace(`/sign-in?next=${encodeURIComponent(here)}`);
    }
  }, [isPending, user, router]);

  return {
    user: user ?? null,
    isPending,
    isError,
    error,
    allowed: !!user && (!role || user.role === role),
  };
}