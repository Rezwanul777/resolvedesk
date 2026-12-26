"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CircleCheck, Loader2, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useResetPassword } from "@/hooks/use-auth";
import { passwordSchema } from "@/lib/password-rules";

const schema = z
  .object({
    otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit code."),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, "Repeat your password."),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords do not match.",
  });
type FormValues = z.infer<typeof schema>;

/** Step 2 of password reset: code from the email plus the new password (?email=...). */
export function ResetPasswordForm() {
  const email = useSearchParams().get("email");
  const reset = useResetPassword();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { otp: "", newPassword: "", confirmPassword: "" },
  });

  if (!email) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 p-6" role="alert">
          <p className="text-[15px]">Start from the “Forgot password?” page so we know which account to reset.</p>
          <Button asChild>
            <Link href="/forgot-password">Forgot password</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (reset.isSuccess) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-4 p-6" role="status">
          <span className="flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <CircleCheck className="size-5" aria-hidden="true" />
          </span>
          <h2 className="text-xl font-bold">Password changed</h2>
          <p className="text-[15px] text-muted-foreground">You can sign in with your new password now.</p>
          <Button asChild>
            <Link href="/sign-in">Sign in</Link>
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
          className="flex flex-col gap-4"
          onSubmit={handleSubmit(({ otp, newPassword }) => reset.mutate({ email, otp, newPassword }))}
        >
          {reset.isError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-destructive"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                <strong>Could not reset your password.</strong> {reset.error.message}
              </span>
            </div>
          )}
          <p className="text-[15px] text-muted-foreground">
            We sent a code to <strong className="text-foreground">{email}</strong>.
          </p>
          {(
            [
              ["otp", "6-digit code", "text", "one-time-code"],
              ["newPassword", "New password", "password", "new-password"],
              ["confirmPassword", "Repeat new password", "password", "new-password"],
            ] as const
          ).map(([id, label, type, autoComplete]) => (
            <div key={id} className="flex flex-col gap-1.5">
              <Label htmlFor={id}>{label}</Label>
              <Input
                id={id}
                type={type}
                autoComplete={autoComplete}
                inputMode={id === "otp" ? "numeric" : undefined}
                aria-invalid={!!errors[id]}
                {...register(id)}
              />
              {errors[id] && <p className="text-sm text-destructive">{errors[id]?.message}</p>}
            </div>
          ))}
          <Button type="submit" size="lg" disabled={reset.isPending}>
            {reset.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {reset.isPending ? "Saving…" : "Change password"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}