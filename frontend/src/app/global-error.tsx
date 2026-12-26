
"use client";

import Image from "next/image";
import { useEffect } from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global Application Error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <main className="flex min-h-screen items-center justify-center bg-white px-5 py-12">
          <Card className="w-full max-w-5xl overflow-hidden border-slate-200 shadow-xl shadow-blue-100/40">
            <CardContent className="grid items-center gap-8 p-6 sm:p-10 md:grid-cols-2 md:p-14">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-red-50 px-4 py-2 text-sm font-medium text-red-600">
                  <AlertTriangle size={16} />
                  Critical Error
                </div>

                <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  Application <span className="text-blue-600">Error</span>
                </h1>

                <p className="mt-4 leading-7 text-slate-500">
                  We encountered a critical application error.
                  Please try reloading the application.
                </p>

                {error.digest && (
                  <p className="mt-4 text-xs text-slate-400">
                    Error ID: {error.digest}
                  </p>
                )}

                <div className="mt-8 flex flex-wrap gap-3">
                  <Button onClick={reset} className="gap-2 bg-blue-600 hover:bg-blue-700">
                    <RefreshCw size={16} />
                    Reload Application
                  </Button>

                  <Button asChild variant="outline" className="gap-2">
                    <a href="/">
                      <Home size={16} />
                      Go Home
                    </a>
                  </Button>
                </div>
              </div>

              <div className="flex justify-center">
                <Image
                  src="/images/global-error-illustration.png"
                  alt="Critical application error illustration"
                  width={480}
                  height={420}
                  priority
                  className="h-auto w-full max-w-sm object-contain"
                />
              </div>
            </CardContent>
          </Card>
        </main>
      </body>
    </html>
  );
}
