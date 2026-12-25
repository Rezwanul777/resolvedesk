"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/** Shown if a screen crashes. The message is generic on purpose: details stay in the console. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-secondary p-6">
      <Card className="max-w-md">
        <CardContent className="flex flex-col items-start gap-3 p-8" role="alert">
          <h1 className="text-[26px] font-bold leading-tight">Something went wrong</h1>
          <p className="text-[15px] text-muted-foreground">Nothing was lost. Try again, and if it keeps happening, tell your team.</p>
          <Button onClick={reset}>Try again</Button>
        </CardContent>
      </Card>
    </main>
  );
}