import type { Metadata } from "next";

import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata: Metadata = { title: "Sign in | ResolveDesk" };

export default function SignInPage() {
  return (
    <AuthShell
      title="Sign in to ResolveDesk"
      description="Track your requests and reply to the support team. Staff sign in here too."
    >
      <SignInForm />
    </AuthShell>
  );
}
