"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CircleCheck, Loader2, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  useAdminCreateWorkspace,
  useCreateWorkspace,
  useSlugAvailable,
} from "@/hooks/use-workspaces";
import { ApiError } from "@/lib/api-client";
import {
  SLUG_MAX,
  SLUG_MIN,
  SLUG_PATTERN,
  slugify,
  type Workspace,
} from "@/types/workspace";

const schema = z.object({
  name: z.string().trim().min(2, "Enter the business name.").max(60, "Use at most 60 characters."),
  slug: z
    .string()
    .min(SLUG_MIN, `Use at least ${SLUG_MIN} characters.`)
    .max(SLUG_MAX, `Use at most ${SLUG_MAX} characters.`)
    .regex(SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens only."),
  timeZone: z.string().min(1, "Choose a time zone."),
  // Only used by the super admin. Checked again in onSubmit.
  managerEmail: z.string(),
});

type FormValues = z.infer<typeof schema>;

const FALLBACK_ZONES = ["Asia/Dhaka", "Asia/Kolkata", "Europe/London", "America/New_York", "UTC"];

function useTimeZones() {
  return useMemo(() => {
    try {
      const zones = Intl.supportedValuesOf("timeZone");
      return zones.includes("UTC") ? zones : ["UTC", ...zones];
    } catch {
      return FALLBACK_ZONES;
    }
  }, []);
}

function useDebounced<T>(value: T, ms = 400): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

type Props = {
  /** "self": I am the owner and become Manager. "admin": the super admin picks the Manager. */
  mode: "self" | "admin";
  onCreated: (workspace: Workspace) => void;
  onCancel?: () => void;
};

export function CreateBusinessForm({ mode, onCreated, onCancel }: Props) {
  const zones = useTimeZones();
  const selfCreate = useCreateWorkspace();
  const adminCreate = useAdminCreateWorkspace();
  const create = mode === "admin" ? adminCreate : selfCreate;

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    control,
    formState: { errors, dirtyFields },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", slug: "", timeZone: "Asia/Dhaka", managerEmail: "" },
  });

  // Suggest an address from the name until the person edits the address themselves.
  const name = useWatch({ control, name: "name" });
  useEffect(() => {
    if (!dirtyFields.slug) setValue("slug", slugify(name));
  }, [name, dirtyFields.slug, setValue]);

  const slug = useWatch({ control, name: "slug" });
  const slugLooksValid = slug.length >= SLUG_MIN && slug.length <= SLUG_MAX && SLUG_PATTERN.test(slug);
  const checkedSlug = useDebounced(slugLooksValid ? slug : "");
  const availability = useSlugAvailable(checkedSlug);
  const waiting = slugLooksValid && checkedSlug !== slug;
  const taken = slugLooksValid && !waiting && availability.data === false;

  function onSubmit(values: FormValues) {
    const managerEmail = values.managerEmail.trim();
    if (mode === "admin" && !z.string().email().safeParse(managerEmail).success) {
      setError("managerEmail", { message: "Enter the manager's email address." });
      return;
    }
    const base = { name: values.name, slug: values.slug, timeZone: values.timeZone };
    const options = {
      onSuccess: onCreated,
      onError: (error: Error) => {
        if (!(error instanceof ApiError)) return;
        for (const [field, message] of Object.entries(error.fields)) {
          if (field in schema.shape) setError(field as keyof FormValues, { message });
        }
      },
    };
    if (mode === "admin") adminCreate.mutate({ ...base, managerEmail }, options);
    else selfCreate.mutate(base, options);
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      {create.isError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-destructive"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            <strong>Could not create the business.</strong> {create.error.message}
          </span>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="name">Business name</Label>
        <Input
          id="name"
          placeholder="Northwind Store"
          autoComplete="organization"
          aria-invalid={!!errors.name}
          {...register("name")}
        />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="slug">Address name</Label>
        <div className="flex items-center gap-2">
          <span className="shrink-0 text-sm text-muted-foreground">/b/</span>
          <Input
            id="slug"
            placeholder="northwind"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={!!errors.slug || taken}
            aria-describedby="slug-help"
            {...register("slug")}
          />
        </div>
        <p id="slug-help" className="text-sm text-muted-foreground" aria-live="polite">
          {errors.slug ? (
            <span className="text-destructive">{errors.slug.message}</span>
          ) : !slugLooksValid ? (
            "This is the link your customers use to reach you."
          ) : waiting || availability.isFetching ? (
            "Checking…"
          ) : taken ? (
            <span className="text-destructive">This address is already taken. Try another.</span>
          ) : availability.data ? (
            <span className="inline-flex items-center gap-1 text-accent-foreground">
              <CircleCheck className="size-4" aria-hidden="true" /> Available
            </span>
          ) : (
            "This is the link your customers use to reach you."
          )}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="timeZone">Time zone</Label>
        <Select id="timeZone" aria-invalid={!!errors.timeZone} {...register("timeZone")}>
          {zones.map((zone) => (
            <option key={zone} value={zone}>
              {zone}
            </option>
          ))}
        </Select>
        <p className="text-sm text-muted-foreground">Deadlines and working hours use this time zone.</p>
        {errors.timeZone && <p className="text-sm text-destructive">{errors.timeZone.message}</p>}
      </div>

      {mode === "admin" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="managerEmail">Manager&apos;s email</Label>
          <Input
            id="managerEmail"
            type="email"
            placeholder="manager@business.com"
            autoComplete="off"
            aria-invalid={!!errors.managerEmail}
            {...register("managerEmail")}
          />
          <p className="text-sm text-muted-foreground">
            If they already have an account they become Manager now. Otherwise they get an
            invitation by email and set their own password.
          </p>
          {errors.managerEmail && (
            <p className="text-sm text-destructive">{errors.managerEmail.message}</p>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-3 pt-1">
        <Button type="submit" size="lg" disabled={create.isPending || taken}>
          {create.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {create.isPending ? "Creating…" : mode === "self" ? "Create business and pay" : "Create business"}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" size="lg" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
