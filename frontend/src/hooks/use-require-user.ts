"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useCurrentUser } from "@/hooks/use-auth";
import type { Role } from "@/types/auth";

/**
 * Use at the top of a page that needs a signed-in person.
 * Sends signed-out visitors to /sign-in. Pass a role to also require it.
 *   const { user, isPending, allowed } = useRequireUser("ADMIN");
 */
export function useRequireUser(role?: Role) {
  const router = useRouter();
  const { data: user, isPending } = useCurrentUser();

  useEffect(() => {
    if (!isPending && !user) router.replace("/sign-in");
  }, [isPending, user, router]);

  return {
    user: user ?? null,
    isPending,
    allowed: !!user && (!role || user.role === role),
  };
}