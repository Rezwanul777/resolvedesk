"use client";

import Link from "next/link";
import { SearchX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCustomerBusiness } from "@/hooks/use-customer-business";
import { ApiError } from "@/lib/api-client";
import type { PublicWorkspace } from "@/types/workspace";

type Props = {
  slug: string;
  children: (business: PublicWorkspace) => React.ReactNode;
};

/**
 * Wraps every customer screen: waits for sign-in, loads the business, and shows
 * a "not found" message for a business that does not exist or is paused.
 */
export function CustomerGate({ slug, children }: Props) {
  const { loading, business } = useCustomerBusiness(slug);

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
          <p className="text-[15px] text-muted-foreground">
            {notFound
              ? "Check the link you were given, or ask the business to send it again."
              : (business.error?.message ?? "Try again in a moment.")}
          </p>
          <Button asChild variant="outline">
            <Link href="/">Go to home</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }
  return <>{children(business.data)}</>;
}