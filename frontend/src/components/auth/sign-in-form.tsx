"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, TriangleAlert } from "lucide-react";

import { GoogleAuthSection } from "@/components/auth/google-auth-section";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCurrentUser, useSignIn } from "@/hooks/use-auth";
import { safeNextPath, withNext } from "@/lib/next-path";
import {
  DEMO_ADMIN_CREDENTIALS,
  DEMO_AGENT_CREDENTIALS,
  DEMO_CREDENTIALS,
  DEMO_MANAGER_CREDENTIALS,
  USE_MOCK_AUTH,
} from "@/lib/auth-api";

const schema = z.object({
  email: z.string().min(1, "Enter your email address.").email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

type FormValues = z.infer<typeof schema>;

export function SignInForm() {
  const router = useRouter();
  const next = safeNextPath(useSearchParams().get("next"));
  const { data: user } = useCurrentUser();
  const signIn = useSignIn();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  // Already signed in? Go home.
  useEffect(() => {
    if (user) router.replace(next ?? "/");
  }, [user, router, next]);

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardContent className="p-6">
          <form
            noValidate
            onSubmit={handleSubmit((values) => signIn.mutate(values))}
            className="flex flex-col gap-4"
          >
            {signIn.isError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-destructive"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  <strong>Could not sign you in.</strong> {signIn.error.message}
                </span>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "email-error" : undefined}
                {...register("email")}
              />
              {errors.email && (
                <p id="email-error" className="text-sm text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="password">Password</Label>
                <Link href="/forgot-password" className="text-sm text-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="Your password"
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? "password-error" : undefined}
                {...register("password")}
              />
              {errors.password && (
                <p id="password-error" className="text-sm text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button type="submit" size="lg" disabled={signIn.isPending}>
              {signIn.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {signIn.isPending ? "Signing in…" : "Sign in"}
            </Button>
          </form>
          <div className="mt-4">
            <GoogleAuthSection />
          </div>
        </CardContent>
      </Card>

      {USE_MOCK_AUTH && (
        <div className="flex flex-col gap-2 rounded-md border border-dashed border-input bg-background p-3 text-sm text-muted-foreground">
          <strong className="text-foreground">Demo accounts (password123)</strong>
          {[
            { label: "Customer", creds: DEMO_CREDENTIALS },
            { label: "Business manager", creds: DEMO_MANAGER_CREDENTIALS },
            { label: "Support agent", creds: DEMO_AGENT_CREDENTIALS },
            { label: "Platform admin", creds: DEMO_ADMIN_CREDENTIALS },
          ].map(({ label, creds }) => (
            <div key={label} className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {label}: {creds.email}
              </span>
              <button
                type="button"
                className="font-semibold text-primary underline-offset-4 hover:underline"
                onClick={() => {
                  setValue("email", creds.email);
                  setValue("password", creds.password);
                }}
              >
                Fill in
              </button>
            </div>
          ))}
        </div>
      )}

      <p className="text-center text-[15px] text-muted-foreground">
        New here?{" "}
        <Link href={withNext("/sign-up", next)} className="font-semibold text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}