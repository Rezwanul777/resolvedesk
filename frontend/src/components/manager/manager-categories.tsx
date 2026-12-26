"use client";

import { useState } from "react";

import { ErrorBanner, FieldError, Skeleton } from "@/components/manager/bits";
import { ManagerPage } from "@/components/manager/manager-page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useManagerCategories, useSaveCategory, useTeams } from "@/hooks/use-manager";
import { ApiError } from "@/lib/api-client";
import type { ManagerCategory, TeamView } from "@/types/manager";

function CategoryForm({
  workspaceId,
  category,
  teams,
  onDone,
}: {
  workspaceId: string;
  category: ManagerCategory | null;
  teams: TeamView[];
  onDone: () => void;
}) {
  const save = useSaveCategory(workspaceId);
  const [name, setName] = useState(category?.name ?? "");
  const [teamId, setTeamId] = useState(category?.teamId ?? teams.find((t) => t.isDefault)?.id ?? teams[0]?.id ?? "");
  const [active, setActive] = useState(category?.active ?? true);
  const fields = save.error instanceof ApiError ? save.error.fields : {};

  return (
    <Card className="border-primary">
      <CardContent className="flex max-w-xl flex-col gap-4 p-5">
        <h2 className="text-lg font-bold">{category ? `Edit ${category.name}` : "New category"}</h2>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cat-name">Name</Label>
          <Input id="cat-name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!fields.name} />
          <FieldError message={fields.name} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cat-team">Goes to team</Label>
          <Select id="cat-team" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
          <FieldError message={fields.teamId} />
        </div>
        <Switch checked={active} onCheckedChange={setActive} label="Shown to customers" hint="A hidden category keeps its old tickets but cannot be picked for new ones." />
        {save.isError && !Object.keys(fields).length && <ErrorBanner title="Could not save." message={save.error.message} />}
        <div className="flex gap-3">
          <Button disabled={save.isPending} onClick={() => save.mutate({ id: category?.id, name, teamId, active }, { onSuccess: onDone })}>
            {save.isPending ? "Saving…" : "Save category"}
          </Button>
          <Button variant="outline" onClick={onDone}>Cancel</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function Content({ workspaceId }: { workspaceId: string }) {
  const categories = useManagerCategories(workspaceId);
  const teams = useTeams(workspaceId);
  const [editing, setEditing] = useState<string | null>(null);
  const current = categories.data?.find((c) => c.id === editing) ?? null;

  return (
    <div className="flex flex-col gap-5">
      <div><Button onClick={() => setEditing("new")}>Add category</Button></div>
      {categories.isPending ? (
        <Skeleton />
      ) : categories.isError ? (
        <ErrorBanner title="Could not load categories." message={categories.error.message} />
      ) : (
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-left text-[15px]">
              <thead className="border-b text-sm text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Category</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Goes to team</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Tickets</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Customers can pick it</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {categories.data.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3.5 font-semibold">{c.name}</td>
                    <td className="px-4 py-3.5">{c.teamName}</td>
                    <td className="px-4 py-3.5">{c.ticketCount}</td>
                    <td className="px-4 py-3.5"><Badge variant={c.active ? "success" : "neutral"}>{c.active ? "Yes" : "Hidden"}</Badge></td>
                    <td className="px-4 py-3.5 text-right"><Button variant="outline" size="sm" onClick={() => setEditing(c.id)}>Edit</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
      {editing && teams.data && (editing === "new" || current) && (
        <CategoryForm key={editing} workspaceId={workspaceId} category={editing === "new" ? null : current} teams={teams.data} onDone={() => setEditing(null)} />
      )}
    </div>
  );
}

/** /b/<slug>/manager/categories */
export function ManagerCategories({ slug }: { slug: string }) {
  return (
    <ManagerPage slug={slug} active="categories" title="Categories" subtitle="What customers choose when they raise a request. Each one goes to a team.">
      {({ business }) => <Content workspaceId={business.id} />}
    </ManagerPage>
  );
}