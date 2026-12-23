"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, MailCheck, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useVerifyEmail } from "@/hooks/use-auth";
import { DEMO_OTP, USE_MOCK_AUTH } from "@/lib/auth-api";

const schema = z.object({
  otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit code."),
});

type FormValues = z.infer<typeof schema>;

/** Asks for the 6-digit code the backend emailed after sign-up (?email=...). */
export function VerifyEmailCard() {
  const email = useSearchParams().get("email");
  const verify = useVerifyEmail();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { otp: "" } });

  if (!email) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-4 p-6" role="status">
          <span className="flex size-11 items-center justify-center rounded-full bg-red-50 text-destructive">
            <TriangleAlert className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-xl font-bold">We do not know which email to verify</h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
              Create your account first and we will send you a code.
            </p>
          </div>
          <Button asChild>
            <Link href="/sign-up">Back to sign up</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-6">
        <form
          noValidate
          onSubmit={handleSubmit(({ otp }) => verify.mutate({ email, otp }))}
          className="flex flex-col gap-4"
        >
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <MailCheck className="size-5" aria-hidden="true" />
            </span>
            <p className="text-[15px] leading-relaxed text-muted-foreground">
              We sent a 6-digit code to <strong className="text-foreground">{email}</strong>. It
              works for 5 minutes.
            </p>
          </div>

          {verify.isError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-destructive"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{verify.error.message}</span>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="otp">Verification code</Label>
            <Input
              id="otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              aria-invalid={!!errors.otp}
              aria-describedby={errors.otp ? "otp-error" : undefined}
              {...register("otp")}
            />
            {errors.otp && (
              <p id="otp-error" className="text-sm text-destructive">
                {errors.otp.message}
              </p>
            )}
          </div>

          <Button type="submit" size="lg" disabled={verify.isPending}>
            {verify.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {verify.isPending ? "Verifying…" : "Verify and continue"}
          </Button>

          {USE_MOCK_AUTH && (
            <p className="text-sm text-muted-foreground">
              <strong className="text-foreground">Demo mode:</strong> the code is {DEMO_OTP}.
            </p>
          )}

          <p className="text-sm text-muted-foreground">
            Wrong email or code expired?{" "}
            <Link href="/sign-up" className="font-semibold text-primary hover:underline">
              Register again
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
