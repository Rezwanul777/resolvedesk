"use client";

import Link from "next/link";
import { Lock, SearchX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useStaffBusiness } from "@/hooks/use-staff-business";
import { ApiError } from "@/lib/api-client";
import type { User } from "@/types/auth";
import type { PublicWorkspace } from "@/types/workspace";

type Props = {
  slug: string;
  children: (ctx: { business: PublicWorkspace; user: User }) => React.ReactNode;
};

/** Wraps every support-team screen: sign-in, business found, and the person is an agent or manager. */
export function StaffGate({ slug, children }: Props) {
  const { loading, business, user, isStaff } = useStaffBusiness(slug);

  if (loading) {
    return <div className="h-48 animate-pulse rounded-xl bg-secondary" aria-label="Loading" />;
  }

  if (business.isError || !business.data) {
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
          <Button asChild variant="outline">
            <Link href="/">Go to home</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!isStaff || !user) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 p-6" role="alert">
          <span className="flex size-11 items-center justify-center rounded-full bg-amber-50 text-amber-800">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-bold">This area is for the support team</h1>
          <p className="text-[15px] text-muted-foreground">
            Your account is not an agent or manager of {business.data.name}. Ask the business&apos;s
            manager to add you.
          </p>
          <Button asChild variant="outline">
            <Link href={`/b/${slug}`}>Go to the help centre</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return <>{children({ business: business.data, user })}</>;
}