"use client";

import Link from "next/link";
import { Inbox, LifeBuoy, ListChecks, SearchX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCurrentUser } from "@/hooks/use-auth";
import { useCategories } from "@/hooks/use-tickets";
import { useMyWorkspaces, usePublicWorkspace } from "@/hooks/use-workspaces";
import { ApiError } from "@/lib/api-client";
import { withNext } from "@/lib/next-path";

/** The public front door of one business: /b/<slug>. */
export function BusinessPortal({ slug }: { slug: string }) {
  const business = usePublicWorkspace(slug);
  const { data: user } = useCurrentUser();
  const mine = useMyWorkspaces(!!user);
  const categories = useCategories(user ? business.data?.id : undefined);
  // A business with no active category cannot take requests yet.
  const notReady = !!user && categories.isSuccess && categories.data.length === 0;

  if (business.isPending) {
    return <div className="h-48 animate-pulse rounded-xl bg-secondary" aria-label="Loading" />;
  }

  if (business.isError) {
    const notFound = business.error instanceof ApiError && business.error.status === 404;
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 p-6" role="alert">
          <span className="flex size-11 items-center justify-center rounded-full bg-red-50 text-destructive">
            <SearchX className="size-5" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-bold">
            {notFound ? "We could not find this business" : "Something went wrong"}
          </h1>
          <p className="text-[15px] text-muted-foreground">
            {notFound
              ? "Check the link you were given, or ask the business to send it again."
              : business.error.message}
          </p>
          <Button asChild variant="outline">
            <Link href="/">Go to home</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const membership = mine.data?.find((m) => m.workspace.slug === slug);
  const isManager = membership?.roles.includes("MANAGER");
  const isStaff = isManager || membership?.roles.includes("AGENT");

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl bg-navy p-8 text-white">
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-300">Help centre</p>
        <h1 className="mt-2 text-4xl font-bold leading-tight">{business.data.name}</h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-300">
          Tell us what went wrong and we will get back to you. You can follow every request here.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          {user ? (
            <>
              {notReady ? (
                <p role="status" className="max-w-md rounded-md bg-slate-800 p-3 text-[15px] text-slate-200">
                  {isManager ? (
                    <>This business cannot take requests yet. <Link className="font-semibold underline" href={`/b/${slug}/manager`}>Finish the setup checklist</Link>.</>
                  ) : (
                    "This business is not ready for requests yet. Please try again later."
                  )}
                </p>
              ) : (
                <Button size="lg" asChild>
                  <Link href={`/b/${slug}/new`}>
                    <LifeBuoy className="size-4" aria-hidden="true" /> Get help
                  </Link>
                </Button>
              )}
              <Button
                size="lg"
                variant="outline"
                className="border-slate-500 bg-transparent text-white hover:bg-slate-800"
                asChild
              >
                <Link href={`/b/${slug}/tickets`}>
                  <ListChecks className="size-4" aria-hidden="true" /> My requests
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="border-slate-500 bg-transparent text-white hover:bg-slate-800" asChild>
                <Link href={`/b/${slug}/help`}>Help articles</Link>
              </Button>
            </>
          ) : (
            <>
              <Button size="lg" asChild>
                <Link href={withNext("/sign-up", `/b/${slug}/new`)}>Create account to get help</Link>
              </Button>
              <Button size="lg" variant="outline" className="border-slate-500 bg-transparent text-white hover:bg-slate-800" asChild>
                <Link href={withNext("/sign-in", `/b/${slug}/new`)}>Sign in</Link>
              </Button>
              <Button size="lg" variant="outline" className="border-slate-500 bg-transparent text-white hover:bg-slate-800" asChild>
                <Link href={`/b/${slug}/help`}>Help articles</Link>
              </Button>
            </>
          )}
        </div>
      </div>

      {isStaff && (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5 text-[15px] leading-relaxed">
            <span>
              <strong>{isManager ? "You manage this business." : "You are on the support team."}</strong>{" "}
              Open the inbox to answer customers.
              {isManager && ""}
            </span>
            <div className="flex flex-wrap gap-3">
              {isManager && (
                <Button asChild variant="outline">
                  <Link href={`/b/${slug}/manager`}>Manager area</Link>
                </Button>
              )}
              <Button asChild>
                <Link href={`/b/${slug}/agent`}>
                  <Inbox className="size-4" aria-hidden="true" /> Agent inbox
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}