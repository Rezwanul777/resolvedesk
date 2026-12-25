"use client";

import { useState } from "react";

import { ErrorBanner, FieldError, Skeleton } from "@/components/manager/bits";
import { ManagerPage } from "@/components/manager/manager-page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDeleteTeam, useMembers, useSaveTeam, useTeams } from "@/hooks/use-manager";
import { ApiError } from "@/lib/api-client";
import type { MemberRow, TeamView } from "@/types/manager";

function TeamForm({
  workspaceId,
  team,
  staff,
  onDone,
}: {
  workspaceId: string;
  team: TeamView | null;
  staff: MemberRow[];
  onDone: () => void;
}) {
  const save = useSaveTeam(workspaceId);
  const del = useDeleteTeam(workspaceId);
  const [name, setName] = useState(team?.name ?? "");
  const [memberIds, setMemberIds] = useState<string[]>(team?.members.map((m) => m.id) ?? []);
  const [isDefault, setIsDefault] = useState(team?.isDefault ?? false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fields = save.error instanceof ApiError ? save.error.fields : {};
  const active = staff.filter((m) => m.status === "ACTIVE");

  return (
    <Card className="border-primary">
      <CardContent className="flex flex-col gap-4 p-5">
        <h2 className="text-lg font-bold">{team ? `Edit ${team.name}` : "New team"}</h2>
        <div className="flex max-w-sm flex-col gap-1.5">
          <Label htmlFor="team-name">Team name</Label>
          <Input id="team-name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!fields.name} />
          <FieldError message={fields.name} />
        </div>
        <fieldset className="flex flex-col gap-2.5">
          <legend className="mb-1 text-sm font-semibold">Members</legend>
          {active.length === 0 && <p className="text-sm text-muted-foreground">Invite people on the Team members page first.</p>}
          {active.map((m) => (
            <div key={m.id} className="flex items-center gap-2.5">
              <Checkbox
                id={`m-${m.id}`}
                checked={memberIds.includes(m.id)}
                onCheckedChange={(v) => setMemberIds((ids) => (v ? [...ids, m.id] : ids.filter((i) => i !== m.id)))}
              />
              <Label htmlFor={`m-${m.id}`} className="font-normal">{m.name} <span className="text-muted-foreground">({m.email})</span></Label>
            </div>
          ))}
        </fieldset>
        <div className="flex items-center gap-2.5">
          <Checkbox id="team-default" checked={isDefault} disabled={team?.isDefault} onCheckedChange={(v) => setIsDefault(v === true)} />
          <Label htmlFor="team-default" className="font-normal">
            Make this the default team (gets tickets of categories without a team)
          </Label>
        </div>
        <FieldError message={fields.isDefault} />
        {save.isError && !Object.keys(fields).length && <ErrorBanner title="Could not save." message={save.error.message} />}
        {del.isError && <ErrorBanner title="Could not delete." message={del.error.message} />}
        <div className="flex flex-wrap gap-3">
          <Button disabled={save.isPending} onClick={() => save.mutate({ id: team?.id, name, memberIds, isDefault }, { onSuccess: onDone })}>
            {save.isPending ? "Saving…" : "Save team"}
          </Button>
          <Button variant="outline" onClick={onDone}>Cancel</Button>
          {team && !team.isDefault && (
            confirmDelete ? (
              <Button variant="destructive" disabled={del.isPending} onClick={() => del.mutate(team.id, { onSuccess: onDone })}>
                Yes, delete this team
              </Button>
            ) : (
              <Button variant="ghost" onClick={() => setConfirmDelete(true)}>Delete team</Button>
            )
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function Content({ workspaceId }: { workspaceId: string }) {
  const teams = useTeams(workspaceId);
  const members = useMembers(workspaceId);
  // "new", a team id, or nothing.
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button onClick={() => setEditing("new")}>Add team</Button>
      </div>
      {editing === "new" && <TeamForm key="new" workspaceId={workspaceId} team={null} staff={members.data ?? []} onDone={() => setEditing(null)} />}
      {teams.isPending ? (
        <Skeleton />
      ) : teams.isError ? (
        <ErrorBanner title="Could not load teams." message={teams.error.message} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {teams.data.map((t) =>
            editing === t.id ? (
              <div key={t.id} className="md:col-span-2">
                <TeamForm workspaceId={workspaceId} team={t} staff={members.data ?? []} onDone={() => setEditing(null)} />
              </div>
            ) : (
              <Card key={t.id}>
                <CardContent className="flex flex-col gap-3 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-bold">{t.name}</h2>
                    {t.isDefault && <Badge>Default team</Badge>}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground">Members</p>
                    <p className="text-[15px]">{t.members.length ? t.members.map((m) => m.name).join(", ") : "No members yet"}</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground">Handles categories</p>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {t.categories.length ? t.categories.map((c) => <Badge key={c} variant="neutral">{c}</Badge>) : <span className="text-[15px]">None</span>}
                    </div>
                  </div>
                  <div>
                    <Button variant="outline" size="sm" onClick={() => setEditing(t.id)}>Edit team</Button>
                  </div>
                </CardContent>
              </Card>
            ),
          )}
        </div>
      )}
    </div>
  );
}

/** /b/<slug>/manager/teams */
export function ManagerTeams({ slug }: { slug: string }) {
  return (
    <ManagerPage slug={slug} active="teams" title="Teams" subtitle="A ticket goes to the team of its category. The default team gets everything else.">
      {({ business }) => <Content workspaceId={business.id} />}
    </ManagerPage>
  );
}