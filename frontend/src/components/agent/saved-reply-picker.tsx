"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useDeleteMyReply, useSaveMyReply, useSavedReplies } from "@/hooks/use-agent";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { unfilledPlaceholders, type SavedReply, type SavedReplyScope } from "@/types/agent";

/**
 * Saved replies inside the reply box: a Shared tab (the Manager's, read-only) and a Mine tab (the agent's own).
 * Insert puts a COPY of the text in the box, so editing it never changes the saved reply.
 * Blanks such as {{order number}} are listed next to the box and Send stays off until they are gone.
 */
export function SavedReplyPicker({ workspaceId, onInsert }: { workspaceId: string; onInsert: (text: string) => void }) {
  const replies = useSavedReplies(workspaceId);
  const save = useSaveMyReply(workspaceId);
  const del = useDeleteMyReply(workspaceId);
  const [tab, setTab] = useState<SavedReplyScope>("SHARED");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<{ id?: string; title: string; body: string } | null>(null);
  const fields = save.error instanceof ApiError ? save.error.fields : {};

  if (!replies.data) return null;
  const shown = replies.data
    .filter((r) => (r.scope ?? "SHARED") === tab)
    .filter((r) => !search.trim() || r.title.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <details className="rounded-md border bg-background p-3">
      <summary className="cursor-pointer text-sm font-semibold">Saved replies</summary>
      <div className="mt-3 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Saved reply lists" className="flex gap-2">
            {(["SHARED", "PERSONAL"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => { setTab(t); setEditing(null); }}
                className={cn("h-9 cursor-pointer rounded-md border px-3 text-sm font-semibold", tab === t ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-secondary")}
              >
                {t === "SHARED" ? "Shared" : "Mine"}
              </button>
            ))}
          </div>
          <Input aria-label="Search saved replies by title" placeholder="Search by title" className="h-9 flex-1 basis-40" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        {editing ? (
          <div className="flex flex-col gap-2 rounded-md border p-3">
            <Label htmlFor="mine-title">Title</Label>
            <Input id="mine-title" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} aria-invalid={!!fields.title} />
            {fields.title && <p className="text-sm text-destructive">{fields.title}</p>}
            <Label htmlFor="mine-body">Message</Label>
            <Textarea id="mine-body" rows={4} value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} aria-invalid={!!fields.body} />
            {fields.body && <p className="text-sm text-destructive">{fields.body}</p>}
            <p className="text-sm text-muted-foreground">Use {"{{"}order number{"}}"} for a blank you fill in before sending.</p>
            <div className="flex gap-2">
              <Button type="button" size="sm" disabled={save.isPending} onClick={() => save.mutate(editing, { onSuccess: () => setEditing(null) })}>
                {save.isPending ? "Saving…" : "Save reply"}
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </div>
        ) : (
          <>
            {shown.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {search ? "No reply matches that title." : tab === "SHARED" ? "Your manager has not added shared replies yet." : "You have no replies of your own yet."}
              </p>
            ) : (
              <ul className="flex flex-col divide-y rounded-md border">
                {shown.map((r: SavedReply) => {
                  const blanks = unfilledPlaceholders(r.body);
                  return (
                    <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{r.title}</p>
                        {blanks.length > 0 && <p className="text-sm text-muted-foreground">Has blanks: {blanks.join(", ")}</p>}
                      </div>
                      <div className="flex gap-1.5">
                        <Button type="button" size="sm" variant="outline" onClick={() => onInsert(r.body)}>Insert</Button>
                        {tab === "PERSONAL" && (
                          <>
                            <Button type="button" size="icon" variant="ghost" aria-label={`Edit ${r.title}`} onClick={() => setEditing({ id: r.id, title: r.title, body: r.body })}>
                              <Pencil className="size-4" aria-hidden="true" />
                            </Button>
                            <Button type="button" size="icon" variant="ghost" aria-label={`Delete ${r.title}`} disabled={del.isPending} onClick={() => del.mutate(r.id)}>
                              <Trash2 className="size-4" aria-hidden="true" />
                            </Button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {tab === "PERSONAL" && (
              <div>
                <Button type="button" size="sm" variant="outline" onClick={() => setEditing({ title: "", body: "" })}>
                  <Plus className="size-4" aria-hidden="true" /> New reply of my own
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </details>
  );
}
