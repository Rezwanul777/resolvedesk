"use client";

import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/** Shown if a screen crashes. The message is generic on purpose: details stay in the console. */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application Error:", error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-secondary p-6">
      <Card className="max-w-md">
        <CardContent className="flex flex-col items-start gap-3 p-8" role="alert">
          <h1 className="text-[26px] font-bold leading-tight">Something went wrong</h1>
          <p className="text-[15px] text-muted-foreground">Nothing was lost. Try again, and if it keeps happening, tell your team.</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={reset}>Try again</Button>
            <Button asChild variant="outline">
              <Link href="/">Go home</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
