"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import {
  changePassword,
  forgotPassword,
  getCurrentUser,
  resetPassword,
  signIn,
  signOut,
  googleSignIn,
  signUp,
  updateProfile,
  verifyEmail,
} from "@/lib/auth-api";
import { uploadProfileImage } from "@/lib/user-api";
import { currentNextPath } from "@/lib/next-path";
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
      queryClient.setQueryData(authKeys.me, user);
      router.push(currentNextPath() ?? "/");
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
      queryClient.setQueryData(authKeys.me, user);
      router.push(currentNextPath() ?? "/");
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
      queryClient.setQueryData(authKeys.me, user);
      router.push(currentNextPath() ?? "/");
    },
  });
}

export function useForgotPassword() {
  return useMutation({ mutationFn: forgotPassword });
}

export function useResetPassword() {
  return useMutation({ mutationFn: resetPassword });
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

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProfile,
    onSuccess: (user) => queryClient.setQueryData(authKeys.me, user),
  });
}

export function useUploadProfileImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: uploadProfileImage,
    onSuccess: (user) => queryClient.setQueryData(authKeys.me, user),
  });
}

export function useChangePassword() {
  return useMutation({ mutationFn: changePassword });
}