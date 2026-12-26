"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useForgotPassword } from "@/hooks/use-auth";
import { DEMO_OTP, USE_MOCK_AUTH } from "@/lib/auth-api";

const schema = z.object({
  email: z.string().min(1, "Enter your email address.").email("Enter a valid email address."),
});
type FormValues = z.infer<typeof schema>;

/** Step 1 of password reset: ask for the email, the backend sends a 6-digit code. */
export function ForgotPasswordForm() {
  const router = useRouter();
  const forgot = useForgotPassword();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: "" } });

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardContent className="p-6">
          <form
            noValidate
            className="flex flex-col gap-4"
            onSubmit={handleSubmit(({ email }) =>
              forgot.mutate(
                { email },
                { onSuccess: () => router.push(`/reset-password?email=${encodeURIComponent(email)}`) },
              ),
            )}
          >
            {forgot.isError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-destructive"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  <strong>Could not send the code.</strong> {forgot.error.message}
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
                {...register("email")}
              />
              {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
            </div>
            <Button type="submit" size="lg" disabled={forgot.isPending}>
              {forgot.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {forgot.isPending ? "Sending…" : "Send reset code"}
            </Button>
            {USE_MOCK_AUTH && (
              <p className="text-sm text-muted-foreground">Demo mode: the code is {DEMO_OTP}.</p>
            )}
          </form>
        </CardContent>
      </Card>
      <p className="text-center text-[15px] text-muted-foreground">
        <Link href="/sign-in" className="font-semibold text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}