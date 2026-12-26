"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useChangePassword, useUpdateProfile } from "@/hooks/use-auth";
import { useRequireUser } from "@/hooks/use-require-user";
import { ApiError } from "@/lib/api-client";
import { passwordSchema } from "@/lib/password-rules";
import type { User } from "@/types/auth";

function ProfileCard({ user }: { user: User }) {
  const update = useUpdateProfile();
  const [name, setName] = useState(user.name);
  const [saved, setSaved] = useState(false);
  const fields = update.error instanceof ApiError ? update.error.fields : {};
  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-6">
        <h2 className="text-lg font-bold">Your details</h2>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="acc-name">Name</Label>
          <Input id="acc-name" value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} aria-invalid={!!fields.name} />
          {fields.name && <p className="text-sm text-destructive">{fields.name}</p>}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="acc-email">Email</Label>
          <Input id="acc-email" value={user.email} readOnly aria-describedby="acc-email-hint" className="bg-secondary" />
          <p id="acc-email-hint" className="text-sm text-muted-foreground">Your email cannot be changed here.</p>
        </div>
        <p className="text-sm text-muted-foreground">Account type: {user.role === "ADMIN" ? "Platform admin" : "Member"}</p>
        {update.isError && !fields.name && <p role="alert" className="text-sm text-destructive">{update.error.message}</p>}
        {saved && <p role="status" className="text-sm font-semibold text-emerald-700">Saved.</p>}
        <div>
          <Button disabled={update.isPending || name.trim() === user.name} onClick={() => update.mutate({ name }, { onSuccess: () => setSaved(true) })}>
            {update.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            Save name
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

const schema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: passwordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.newPassword === v.confirm, { path: ["confirm"], message: "The two passwords do not match." })
  .refine((v) => v.newPassword !== v.currentPassword, { path: ["newPassword"], message: "Choose a different password from the current one." });
type Values = z.infer<typeof schema>;

function PasswordCard() {
  const change = useChangePassword();
  const [done, setDone] = useState(false);
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });

  function onSubmit(v: Values) {
    setDone(false);
    change.mutate(
      { currentPassword: v.currentPassword, newPassword: v.newPassword },
      {
        onSuccess: () => { reset(); setDone(true); },
        onError: (e) => {
          if (e instanceof ApiError && e.fields?.currentPassword) setError("currentPassword", { message: e.fields.currentPassword });
        },
      },
    );
  }

  const rows: { id: keyof Values; label: string; auto: string }[] = [
    { id: "currentPassword", label: "Current password", auto: "current-password" },
    { id: "newPassword", label: "New password", auto: "new-password" },
    { id: "confirm", label: "Repeat new password", auto: "new-password" },
  ];
  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <h2 className="text-lg font-bold">Change password</h2>
          {rows.map((r) => (
            <div key={r.id} className="flex flex-col gap-1.5">
              <Label htmlFor={`pw-${r.id}`}>{r.label}</Label>
              <Input id={`pw-${r.id}`} type="password" autoComplete={r.auto} aria-invalid={!!errors[r.id]} {...register(r.id)} />
              {errors[r.id] && <p className="text-sm text-destructive">{errors[r.id]?.message}</p>}
            </div>
          ))}
          <p className="text-sm text-muted-foreground">8 to 20 characters with an uppercase letter, a lowercase letter, a number and one of !@#$%^&*.</p>
          {change.isError && !errors.currentPassword && <p role="alert" className="text-sm text-destructive">{change.error.message}</p>}
          {done && <p role="status" className="text-sm font-semibold text-emerald-700">Your password was changed.</p>}
          <div>
            <Button type="submit" disabled={change.isPending}>
              {change.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              Change password
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

/** /account */
export function AccountPage() {
  const { user, isPending } = useRequireUser();
  if (isPending || !user) return <div className="h-48 animate-pulse rounded-xl bg-background" aria-label="Loading" />;
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <h1 className="text-[28px] font-bold leading-tight">Your account</h1>
      <ProfileCard user={user} />
      <PasswordCard />
    </div>
  );
}