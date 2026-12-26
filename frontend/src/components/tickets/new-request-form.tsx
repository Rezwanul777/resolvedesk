"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CircleCheck, Loader2, TriangleAlert } from "lucide-react";

import { SuggestedArticles } from "@/components/help/suggested-articles";
import { AttachmentPicker } from "@/components/tickets/attachments";
import { CustomerGate } from "@/components/tickets/customer-gate";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useCategories, useCreateTicket } from "@/hooks/use-tickets";
import { ApiError } from "@/lib/api-client";
import {
  BODY_MAX,
  SUBJECT_MAX,
  SUBJECT_MIN,
  URGENCY_OPTIONS,
  type Priority,
  type TicketSummary,
} from "@/types/ticket";

const schema = z.object({
  subject: z
    .string()
    .trim()
    .min(SUBJECT_MIN, `Use at least ${SUBJECT_MIN} characters.`)
    .max(SUBJECT_MAX, `Use at most ${SUBJECT_MAX} characters.`),
  body: z
    .string()
    .trim()
    .min(1, "Describe what happened.")
    .max(BODY_MAX, `Use at most ${BODY_MAX} characters.`),
  categoryId: z.string(),
  urgency: z.string(),
});

type FormValues = z.infer<typeof schema>;

function Form({ slug, workspaceId, businessName }: { slug: string; workspaceId: string; businessName: string }) {
  const categories = useCategories(workspaceId);
  const create = useCreateTicket();
  // One key per form: pressing Submit twice creates one ticket.
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [created, setCreated] = useState<TicketSummary | null>(null);
  const [files, setFiles] = useState<File[]>([]);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { subject: "", body: "", categoryId: "", urgency: "" },
  });

  const subjectText = useWatch({ control, name: "subject" }) ?? "";

  function onSubmit(values: FormValues) {
    const list = categories.data ?? [];
    if (list.length > 1 && !values.categoryId) {
      setError("categoryId", { message: "Choose a category. Pick Other if you are not sure." });
      return;
    }
    create.mutate(
      {
        workspaceId,
        subject: values.subject,
        body: values.body,
        categoryId: values.categoryId || list[0]?.id,
        requestedUrgency: (values.urgency || undefined) as Priority | undefined,
        idempotencyKey,
        files,
      },
      {
        onSuccess: (ticket) => setCreated(ticket),
        onError: (error) => {
          if (!(error instanceof ApiError)) return;
          for (const [field, message] of Object.entries(error.fields)) {
            if (field in schema.shape) setError(field as keyof FormValues, { message });
          }
        },
      },
    );
  }

  if (created) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-4 p-6" role="status">
          <span className="flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <CircleCheck className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-xl font-bold">We got your request</h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
              Your reference is <strong className="text-foreground">{created.ref}</strong>. Follow it
              under My Tickets and reply there.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href={`/b/${slug}/tickets/${created.id}`}>View your request</Link>
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setCreated(null);
                setIdempotencyKey(crypto.randomUUID());
                setFiles([]);
                reset();
              }}
            >
              Send another request
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const list = categories.data ?? [];

  return (
    <Card>
      <CardContent className="p-6">
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          {create.isError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-destructive"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                <strong>Could not send your request.</strong> {create.error.message} Your text is
                still here, so you can try again.
              </span>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="subject">Subject</Label>
            <Input
              id="subject"
              placeholder="Order 5821 says delivered but I have not received it"
              aria-invalid={!!errors.subject}
              {...register("subject")}
            />
            {errors.subject && <p className="text-sm text-destructive">{errors.subject.message}</p>}
          </div>

          <SuggestedArticles slug={slug} subject={subjectText} />

          {list.length > 1 && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="categoryId">Category</Label>
              <Select id="categoryId" aria-invalid={!!errors.categoryId} {...register("categoryId")}>
                <option value="">Choose a category</option>
                {list.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              {errors.categoryId && (
                <p className="text-sm text-destructive">{errors.categoryId.message}</p>
              )}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="urgency">How urgent is this?</Label>
            <Select id="urgency" {...register("urgency")}>
              <option value="">Not sure</option>
              {URGENCY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
            <p className="text-sm text-muted-foreground">
              This is only a suggestion. {businessName} decides the final priority.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="body">What happened?</Label>
            <Textarea
              id="body"
              rows={6}
              placeholder="Give us the details: order numbers, dates, what you expected."
              aria-invalid={!!errors.body}
              {...register("body")}
            />
            {errors.body && <p className="text-sm text-destructive">{errors.body.message}</p>}
          </div>

          <AttachmentPicker files={files} onChange={setFiles} disabled={create.isPending} />

          <div className="flex flex-wrap gap-3">
            <Button type="submit" size="lg" disabled={create.isPending || categories.isPending}>
              {create.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {create.isPending ? "Sending…" : "Send request"}
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href={`/b/${slug}/tickets`}>My Tickets</Link>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

/** /b/<slug>/new */
export function NewRequestForm({ slug }: { slug: string }) {
  return (
    <CustomerGate slug={slug}>
      {(business) => (
        <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
          <div>
            <p className="text-sm font-semibold text-muted-foreground">{business.name}</p>
            <h1 className="text-[30px] font-bold leading-tight">New request</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
              Tell us what went wrong and we will get back to you.
            </p>
          </div>
          <Form slug={slug} workspaceId={business.id} businessName={business.name} />
        </div>
      )}
    </CustomerGate>
  );
}