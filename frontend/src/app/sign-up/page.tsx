import { Suspense } from "react";
import type { Metadata } from "next";

import { AuthShell } from "@/components/auth/auth-shell";
import { SignUpForm } from "@/components/auth/sign-up-form";

export const metadata: Metadata = { title: "Create account | ResolveDesk" };

export default function SignUpPage() {
  return (
    <AuthShell
      title="Create your account"
      description="Submit requests, follow progress and rate the solution. It takes a minute."
    >
      <Suspense fallback={null}>
        <SignUpForm />
      </Suspense>
    </AuthShell>
  );
}