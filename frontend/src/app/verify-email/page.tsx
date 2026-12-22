import { Suspense } from "react";
import type { Metadata } from "next";

import { AuthShell } from "@/components/auth/auth-shell";
import { VerifyEmailCard } from "@/components/auth/verify-email-card";

export const metadata: Metadata = { title: "Verify email | ResolveDesk" };

export default function VerifyEmailPage() {
  return (
    <AuthShell
      title="Verify your email"
      description="Enter the 6-digit code we emailed you to finish creating your account."
    >
      {/* useSearchParams needs a Suspense boundary */}
      <Suspense fallback={null}>
        <VerifyEmailCard />
      </Suspense>
    </AuthShell>
  );
}
