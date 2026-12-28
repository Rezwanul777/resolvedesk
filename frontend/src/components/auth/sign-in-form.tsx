"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { DEMO_CREDENTIALS, USE_MOCK_AUTH } from "@/lib/auth-api";

const schema = z.object({
  email: z
    .string()
    .min(1, "Enter your email address.")
    .email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

type FormValues = z.infer<typeof schema>;

export function SignInForm() {
  const router = useRouter();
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
    if (user) router.replace("/dashboard");
  }, [user, router]);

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
                <TriangleAlert
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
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
                <Link
                  href="/forgot-password"
                  className="text-sm text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="Your password"
                aria-invalid={!!errors.password}
                aria-describedby={
                  errors.password ? "password-error" : undefined
                }
                {...register("password")}
              />
              {errors.password && (
                <p id="password-error" className="text-sm text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button type="submit" size="lg" disabled={signIn.isPending}>
              {signIn.isPending && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              {signIn.isPending ? "Signing in…" : "Sign in"}
            </Button>
          </form>
          <div className="mt-4">
            <GoogleAuthSection />
            <div className="mt-5 text-sm font-semibold">
              Shared demo · All roles use this browser’s saved data
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {["Admin", "Manager", "Agent", "Customer"].map((r) => (
                <a
                  key={r}
                  className="rounded-lg border p-2 text-center text-sm text-primary hover:bg-teal-50"
                  href={"/dashboard?demo=" + r}
                >
                  Demo {r}
                </a>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {USE_MOCK_AUTH && (
        <div className="rounded-md border border-dashed border-input bg-background p-3 text-sm text-muted-foreground">
          <strong className="text-foreground">Demo account:</strong>{" "}
          {DEMO_CREDENTIALS.email} / {DEMO_CREDENTIALS.password}{" "}
          <button
            type="button"
            className="font-semibold text-primary underline-offset-4 hover:underline"
            onClick={() => {
              setValue("email", DEMO_CREDENTIALS.email);
              setValue("password", DEMO_CREDENTIALS.password);
            }}
          >
            Fill in
          </button>
        </div>
      )}

      <p className="text-center text-[15px] text-muted-foreground">
        New here?{" "}
        <Link
          href="/sign-up"
          className="font-semibold text-primary hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
