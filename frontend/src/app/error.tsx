
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";

export default function Error({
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
    <main className="flex min-h-screen items-center justify-center bg-white px-5 py-12">
      <Card className="w-full max-w-5xl overflow-hidden border-slate-200 shadow-xl shadow-blue-100/40">
        <CardContent className="grid items-center gap-8 p-6 sm:p-10 md:grid-cols-2 md:p-14">
          <div className="order-2 md:order-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-red-50 px-4 py-2 text-sm font-medium text-red-600">
              <AlertTriangle size={16} />
              Something went wrong
            </div>

            <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Unexpected <span className="text-blue-600">Error!</span>
            </h1>

            <p className="mt-4 leading-7 text-slate-500">
              Sorry, something unexpected happened.
              Please try again or return to the homepage.
            </p>

            {error.digest && (
              <p className="mt-4 text-xs text-slate-400">
                Error ID: {error.digest}
              </p>
            )}

            <div className="mt-8 flex flex-wrap gap-3">
              <Button onClick={reset} className="gap-2 bg-blue-600 hover:bg-blue-700">
                <RefreshCw size={16} />
                Try Again
              </Button>

              <Button asChild variant="outline" className="gap-2">
                <Link href="/">
                  <Home size={16} />
                  Go Home
                </Link>
              </Button>
            </div>
          </div>

          <div className="order-1 flex justify-center md:order-2">
            <Image
              src="/images/error-illustration.png"
              alt="Friendly illustration showing an unexpected error"
              width={480}
              height={420}
              priority
              className="h-auto w-full max-w-sm object-contain"
            />
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
