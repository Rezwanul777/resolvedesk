"use client";

import { useState } from "react";

import { ErrorBanner, FieldError, Skeleton } from "@/components/manager/bits";
import { ManagerPage } from "@/components/manager/manager-page";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useDeleteSavedReply, useManagerSavedReplies, useSaveSavedReply } from "@/hooks/use-manager";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { SavedReply } from "@/types/manager";

function Editor({ workspaceId, reply, onDone }: { workspaceId: string; reply: SavedReply | null; onDone: () => void }) {
  const save = useSaveSavedReply(workspaceId);
  const del = useDeleteSavedReply(workspaceId);
  const [title, setTitle] = useState(reply?.title ?? "");
  const [body, setBody] = useState(reply?.body ?? "");
  const [confirm, setConfirm] = useState(false);
  const fields = save.error instanceof ApiError ? save.error.fields : {};

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="sr-title">Title</Label>
          <Input id="sr-title" value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!fields.title} />
          <FieldError message={fields.title} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="sr-body">Message</Label>
          <Textarea id="sr-body" rows={6} value={body} onChange={(e) => setBody(e.target.value)} aria-invalid={!!fields.body} />
          <FieldError message={fields.body} />
          <p className="text-sm text-muted-foreground">Agents see these in their Shared tab and can edit the text before they send it. Use {"{{"}order number{"}}"} for a blank the agent must fill in. Agents cannot change shared replies.</p>
        </div>
        {save.isError && !Object.keys(fields).length && <ErrorBanner title="Could not save." message={save.error.message} />}
        <div className="flex flex-wrap gap-3">
          <Button disabled={save.isPending} onClick={() => save.mutate({ id: reply?.id, title, body }, { onSuccess: () => { if (!reply) onDone(); } })}>
            {save.isPending ? "Saving…" : "Save"}
          </Button>
          {reply && (confirm ? (
            <Button variant="destructive" disabled={del.isPending} onClick={() => del.mutate(reply.id, { onSuccess: onDone })}>Yes, delete</Button>
          ) : (
            <Button variant="outline" onClick={() => setConfirm(true)}>Delete</Button>
          ))}
          {save.isSuccess && reply && <span role="status" className="self-center text-sm text-green-800">Saved.</span>}
        </div>
      </CardContent>
    </Card>
  );
}

function Content({ workspaceId }: { workspaceId: string }) {
  const replies = useManagerSavedReplies(workspaceId);
  const [selected, setSelected] = useState<string | null>(null);

  if (replies.isPending) return <Skeleton />;
  if (replies.isError) return <ErrorBanner title="Could not load saved replies." message={replies.error.message} />;
  const current = replies.data.find((r) => r.id === selected) ?? null;

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <div className="flex flex-col gap-3">
        <Button onClick={() => setSelected("new")}>New saved reply</Button>
        <Card>
          <CardContent className="p-0">
            {replies.data.length === 0 ? (
              <p className="p-4 text-[15px] text-muted-foreground">No saved replies yet.</p>
            ) : (
              <ul className="divide-y text-[15px]">
                {replies.data.map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(r.id)}
                      aria-current={selected === r.id}
                      className={cn("w-full cursor-pointer px-4 py-3.5 text-left", selected === r.id ? "bg-accent font-semibold text-accent-foreground" : "hover:bg-secondary")}
                    >
                      {r.title}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
      {selected === "new" || current ? (
        <Editor key={selected ?? "none"} workspaceId={workspaceId} reply={selected === "new" ? null : current} onDone={() => setSelected(null)} />
      ) : (
        <Card><CardContent className="p-6 text-[15px] text-muted-foreground">Choose a saved reply to edit, or create a new one.</CardContent></Card>
      )}
    </div>
  );
}

/** /b/<slug>/manager/saved-replies */
export function ManagerSavedReplies({ slug }: { slug: string }) {
  return (
    <ManagerPage slug={slug} active="saved-replies" title="Saved replies" subtitle="Ready-made answers agents can insert and edit before sending.">
      {({ business }) => <Content workspaceId={business.id} />}
    </ManagerPage>
  );
}