
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Home, Headset } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-5 py-12">
      <Card className="w-full max-w-5xl overflow-hidden border-slate-200 shadow-xl shadow-blue-100/40">
        <CardContent className="grid items-center gap-8 p-6 sm:p-10 md:grid-cols-2 md:p-14">
          <div className="order-2 md:order-1">
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">
              Page Not Found
            </p>

            <h1 className="mt-5 text-7xl font-extrabold tracking-tighter text-blue-600 sm:text-8xl">
              404
            </h1>

            <h2 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
              Oops! Page not found.
            </h2>

            <p className="mt-4 leading-7 text-slate-500">
              The page you're looking for doesn't exist,
              may have been moved, or is temporarily unavailable.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild className="gap-2 bg-blue-600 hover:bg-blue-700">
                <Link href="/">
                  <Home size={16} />
                  Back to Home
                </Link>
              </Button>

              <Button asChild variant="outline" className="gap-2">
                <Link href="/contact">
                  <Headset size={16} />
                  Get Support
                </Link>
              </Button>
            </div>
          </div>

          <div className="order-1 flex justify-center md:order-2">
            <Image
              src="/images/not-found-illustration.png"
              alt="404 page not found illustration"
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
