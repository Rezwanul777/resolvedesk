"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import {
  getCurrentUser,
  signIn,
  signOut,
  googleSignIn,
  signUp,
  verifyEmail,
} from "@/lib/auth-api";
import { chooseDemo } from "@/lib/dashboard-session";
import type { User } from "@/types/auth";

export const authKeys = {
  me: ["auth", "me"] as const,
};

/** The signed-in user, or null. `isPending` is true while we check. */
export function useCurrentUser() {
  return useQuery<User | null>({
    queryKey: authKeys.me,
    queryFn: getCurrentUser,
    staleTime: Infinity,
  });
}

export function useSignIn() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: signIn,
    onSuccess: (user) => {
      chooseDemo(null);
      queryClient.setQueryData(authKeys.me, user);
      router.push("/dashboard");
    },
  });
}

/**
 * Google sign-in. Real mode: pass the `idToken` from the Google button.
 * Demo mode: call with no token and a fake Google account signs in.
 */
export function useGoogleSignIn() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (idToken?: string) => googleSignIn(idToken),
    onSuccess: (user) => {
      chooseDemo(null);
      queryClient.setQueryData(authKeys.me, user);
      router.push("/dashboard");
    },
  });
}

/** Creating an account does not sign you in: the person must enter the emailed code first. */
export function useSignUp() {
  return useMutation({ mutationFn: signUp });
}

/** Confirms the 6-digit code. The backend signs the person in, so we store the user. */
export function useVerifyEmail() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: verifyEmail,
    onSuccess: (user) => {
      chooseDemo(null);
      queryClient.setQueryData(authKeys.me, user);
      router.push("/dashboard");
    },
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      queryClient.setQueryData(authKeys.me, null);
      // Forget everything that belonged to the previous person.
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== "auth" });
      router.push("/");
    },
  });
}
