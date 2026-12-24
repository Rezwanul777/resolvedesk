"use client";

import Link from "next/link";
import { CircleCheck, MailCheck, SearchX } from "lucide-react";

import { ErrorBanner } from "@/components/manager/bits";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCurrentUser } from "@/hooks/use-auth";
import { useAcceptInvitation, useInvitation } from "@/hooks/use-manager";
import { withNext } from "@/lib/next-path";

/** /invite/<token>: the page an invitation email links to. */
export function InviteAccept({ token }: { token: string }) {
  const invitation = useInvitation(token);
  const { data: user, isPending: checking } = useCurrentUser();
  const accept = useAcceptInvitation();
  const here = `/invite/${token}`;

  let body: React.ReactNode;
  if (invitation.isPending || checking) {
    body = <div className="h-40 animate-pulse rounded-xl bg-secondary" aria-label="Loading" />;
  } else if (invitation.isError) {
    body = (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 p-8" role="alert">
          <span className="flex size-12 items-center justify-center rounded-full bg-red-50 text-destructive"><SearchX className="size-6" aria-hidden="true" /></span>
          <h1 className="text-[28px] font-bold">This invitation is not valid any more</h1>
          <p className="text-[15px] text-muted-foreground">It may have been used already, or the link may be wrong. Ask the manager to send a new invitation.</p>
          <Button asChild variant="outline"><Link href="/">Go to home</Link></Button>
        </CardContent>
      </Card>
    );
  } else if (accept.isSuccess) {
    const inv = accept.data;
    body = (
      <Card>
        <CardContent className="flex flex-col items-start gap-4 p-8" role="status">
          <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground"><CircleCheck className="size-6" aria-hidden="true" /></span>
          <h1 className="text-[28px] font-bold">You joined {inv.workspaceName}</h1>
          <Button asChild size="lg"><Link href={`/b/${inv.workspaceSlug}/${inv.role === "MANAGER" ? "manager" : "agent"}`}>{inv.role === "MANAGER" ? "Open the manager dashboard" : "Open the agent inbox"}</Link></Button>
        </CardContent>
      </Card>
    );
  } else {
    const inv = invitation.data;
    body = (
      <Card>
        <CardContent className="flex flex-col items-start gap-4 p-8">
          <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground"><MailCheck className="size-6" aria-hidden="true" /></span>
          <h1 className="text-[28px] font-bold leading-tight">You are invited to {inv.workspaceName}</h1>
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            You will join as {inv.role === "MANAGER" ? "a" : "an"} <strong className="text-foreground">{inv.role === "MANAGER" ? "Manager" : "Agent"}</strong>. The invitation was sent to {inv.email}.
          </p>
          {accept.isError && <ErrorBanner title="Could not accept." message={accept.error.message} />}
          {user ? (
            <Button size="lg" disabled={accept.isPending} onClick={() => accept.mutate(token)}>{accept.isPending ? "Joining…" : "Accept invitation"}</Button>
          ) : (
            <div className="flex flex-wrap gap-3">
              <Button size="lg" asChild><Link href={withNext("/sign-in", here)}>Sign in to accept</Link></Button>
              <Button size="lg" variant="outline" asChild><Link href={withNext("/sign-up", here)}>Create an account</Link></Button>
            </div>
          )}
          <p className="text-sm text-muted-foreground">Use the email address the invitation was sent to.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="min-h-screen bg-secondary">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-6 py-10">{body}</main>
    </div>
  );
}