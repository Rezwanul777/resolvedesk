"use client";

import { useRef, useState } from "react";

import { useUploadProfileImage } from "@/hooks/use-auth";
import { useRequireUser } from "@/hooks/use-require-user";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AccountProfile({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  const { user, isPending, isError, error } = useRequireUser();
  const upload = useUploadProfileImage();
  const fileInput = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState("");

  if (isPending) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading profile" />;
  }
  if (isError) {
    return <p role="alert" className="text-sm text-destructive">Could not load your profile. {error?.message}</p>;
  }
  if (!user) {
    return <p role="status">Redirecting to sign in…</p>;
  }

  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-950">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </header>
      <Card>
        <CardHeader><CardTitle>Personal information</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <Avatar className="size-20">
            {user.imageUrl && <AvatarImage src={user.imageUrl} alt={`${user.name}'s profile`} />}
            <AvatarFallback>{initials || "U"}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col items-start gap-2">
            <Button type="button" variant="outline" disabled={upload.isPending} onClick={() => fileInput.current?.click()}>
              {upload.isPending ? "Uploading…" : "Change photo"}
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              className="sr-only"
              aria-label="Choose profile photo"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
                  setFileError("Choose an image no larger than 5 MB.");
                  return;
                }
                setFileError("");
                upload.mutate(file);
              }}
            />
            {(fileError || upload.isError) && (
              <p role="alert" className="text-sm text-destructive">
                {fileError || upload.error?.message || "Could not upload the photo."}
              </p>
            )}
            {upload.isSuccess && <p role="status" className="text-sm text-emerald-700">Profile photo updated.</p>}
          </div>
          <dl className="grid flex-1 gap-4 sm:grid-cols-2">
            <ProfileValue label="Full name" value={user.name} />
            <ProfileValue label="Email address" value={user.email} />
            <ProfileValue label="Role" value={user.role.replace(/_/g, " ")} />
            <ProfileValue label="Account status" value={user.status ?? "Unknown"} />
          </dl>
        </CardContent>
      </Card>
      <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        Name and email editing are unavailable because the backend has no profile update route. Profile photo upload uses the existing backend endpoint.
      </p>
    </div>
  );
}

function ProfileValue({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 font-medium text-slate-900">{value}</dd>
    </div>
  );
}
