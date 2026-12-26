"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, type UseFormRegister } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, TriangleAlert } from "lucide-react";

import { GoogleAuthSection } from "@/components/auth/google-auth-section";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCurrentUser, useSignUp } from "@/hooks/use-auth";
import { ApiError } from "@/lib/api-client";
import { safeNextPath, withNext } from "@/lib/next-path";

const schema = z
  .object({
    // Same rules as the backend (authValidation.ts).
    name: z.string().trim().min(4, "Use at least 4 characters.").max(20, "Use at most 20 characters."),
    email: z.string().min(1, "Enter your email address.").email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Use at least 8 characters.")
      .max(20, "Use at most 20 characters.")
      .regex(/[A-Z]/, "Add an uppercase letter.")
      .regex(/[a-z]/, "Add a lowercase letter.")
      .regex(/[0-9]/, "Add a number.")
      .regex(/[!@#$%^&*]/, "Add a special character (!@#$%^&*)."),
    confirmPassword: z.string().min(1, "Repeat your password."),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords do not match.",
  });

type FormValues = z.infer<typeof schema>;

type FieldProps = {
  id: keyof FormValues;
  label: string;
  type?: string;
  autoComplete: string;
  placeholder: string;
  error?: string;
  register: UseFormRegister<FormValues>;
};

function Field({ id, label, type = "text", autoComplete, placeholder, error, register }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        {...register(id)}
      />
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function SignUpForm() {
  const router = useRouter();
  const next = safeNextPath(useSearchParams().get("next"));
  const { data: user } = useCurrentUser();
  const signUp = useSignUp();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });

  useEffect(() => {
    if (user) router.replace(next ?? "/");
  }, [user, router, next]);

  function onSubmit({ name, email, password }: FormValues) {
    signUp.mutate(
      { name, email, password },
      {
        // The backend emails a 6-digit code. The next page asks for it.
        onSuccess: () => {
          const query = new URLSearchParams({ email });
          if (next) query.set("next", next);
          router.push(`/verify-email?${query}`);
        },
        onError: (error) => {
          // Show the server's field messages next to the matching inputs.
          if (error instanceof ApiError) {
            for (const [name, message] of Object.entries(error.fields)) {
              if (name in schema.shape) setError(name as keyof FormValues, { message });
            }
          }
        },
      },
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardContent className="p-6">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            {signUp.isError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-destructive"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  <strong>Could not create your account.</strong> {signUp.error.message}
                </span>
              </div>
            )}

            <Field
              id="name"
              label="Full name"
              autoComplete="name"
              placeholder="Your name (4-20 characters)"
              error={errors.name?.message}
              register={register}
            />
            <Field
              id="email"
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              error={errors.email?.message}
              register={register}
            />
            <Field
              id="password"
              label="Password"
              type="password"
              autoComplete="new-password"
              placeholder="8-20 characters, with A-z, 0-9 and !@#$%^&*"
              error={errors.password?.message}
              register={register}
            />
            <Field
              id="confirmPassword"
              label="Repeat password"
              type="password"
              autoComplete="new-password"
              placeholder="Repeat your password"
              error={errors.confirmPassword?.message}
              register={register}
            />

            <Button type="submit" size="lg" disabled={signUp.isPending}>
              {signUp.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {signUp.isPending ? "Creating account…" : "Create account"}
            </Button>
          </form>
          <div className="mt-4">
            <GoogleAuthSection />
          </div>
        </CardContent>
      </Card>

      <p className="text-center text-[15px] text-muted-foreground">
        Already have an account?{" "}
        <Link href={withNext("/sign-in", next)} className="font-semibold text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}