"use client";

import { useState } from "react";

import { ErrorBanner, FieldError, Skeleton, SuccessBanner } from "@/components/manager/bits";
import { ManagerPage } from "@/components/manager/manager-page";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useDeadlines, useMembers, useSaveDeadlines } from "@/hooks/use-manager";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { DURATION_CHOICES, formatMinutes, type DeadlinePolicy } from "@/types/manager";
import { PRIORITY_LABEL, PRIORITY_ORDER, type Priority } from "@/types/ticket";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const PRIORITIES = [...PRIORITY_ORDER].reverse();

function DurationSelect({ id, label, value, onChange }: { id: string; label: string; value: number; onChange: (v: number) => void }) {
  return (
    <Select id={id} aria-label={label} className="h-10" value={value} onChange={(e) => onChange(Number(e.target.value))}>
      {DURATION_CHOICES.map((m) => <option key={m} value={m}>{formatMinutes(m)}</option>)}
    </Select>
  );
}

function Form({ workspaceId, initial }: { workspaceId: string; initial: DeadlinePolicy }) {
  const save = useSaveDeadlines(workspaceId);
  const members = useMembers(workspaceId);
  const [policy, setPolicy] = useState<DeadlinePolicy>(initial);
  const fields = save.error instanceof ApiError ? save.error.fields : {};
  const set = (patch: Partial<DeadlinePolicy>) => setPolicy((p) => ({ ...p, ...patch }));
  const setTimes = (priority: Priority, patch: Partial<DeadlinePolicy["byPriority"][Priority]>) =>
    setPolicy((p) => ({ ...p, byPriority: { ...p.byPriority, [priority]: { ...p.byPriority[priority], ...patch } } }));

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full text-left text-[15px]">
            <thead className="border-b text-sm text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Priority</th>
                <th scope="col" className="px-4 py-3 font-semibold">First reply within</th>
                <th scope="col" className="px-4 py-3 font-semibold">Resolve within</th>
                <th scope="col" className="px-4 py-3 font-semibold">Warn before</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {PRIORITIES.map((p) => (
                <tr key={p}>
                  <th scope="row" className="px-4 py-3 font-semibold">{PRIORITY_LABEL[p]}</th>
                  <td className="px-4 py-3">
                    <DurationSelect id={`first-${p}`} label={`${PRIORITY_LABEL[p]}: first reply within`} value={policy.byPriority[p].firstReplyMinutes} onChange={(v) => setTimes(p, { firstReplyMinutes: v })} />
                  </td>
                  <td className="px-4 py-3">
                    <DurationSelect id={`resolve-${p}`} label={`${PRIORITY_LABEL[p]}: resolve within`} value={policy.byPriority[p].resolveMinutes} onChange={(v) => setTimes(p, { resolveMinutes: v })} />
                    <FieldError message={fields[`resolve-${p}`]} />
                  </td>
                  <td className="px-4 py-3">
                    <DurationSelect id={`warn-${p}`} label={`${PRIORITY_LABEL[p]}: warn before the deadline`} value={policy.byPriority[p].warningMinutes} onChange={(v) => setTimes(p, { warningMinutes: v })} />
                    <FieldError message={fields[`warn-${p}`]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 text-lg font-bold">Working hours</h2>
        <Card>
          <CardContent className="flex max-w-xl flex-col gap-5 p-5">
            <Switch checked={policy.workingHoursOnly} onCheckedChange={(v) => set({ workingHoursOnly: v })} label="Count working hours only" hint="Deadlines pause outside the hours below, in the business time zone." />
            {policy.workingHoursOnly && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="opens">Opens</Label>
                    <Input id="opens" type="time" value={policy.opens} onChange={(e) => set({ opens: e.target.value })} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="closes">Closes</Label>
                    <Input id="closes" type="time" value={policy.closes} onChange={(e) => set({ closes: e.target.value })} aria-invalid={!!fields.closes} />
                    <FieldError message={fields.closes} />
                  </div>
                </div>
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">Working days</legend>
                  <div className="flex flex-wrap gap-2">
                    {DAYS.map((d, i) => {
                      const on = policy.workingDays.includes(i);
                      return (
                        <button
                          key={d}
                          type="button"
                          aria-pressed={on}
                          onClick={() => set({ workingDays: on ? policy.workingDays.filter((x) => x !== i) : [...policy.workingDays, i].sort() })}
                          className={cn("h-10 w-14 cursor-pointer rounded-md border text-sm font-semibold", on ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-secondary")}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                  <FieldError message={fields.workingDays} />
                </fieldset>
              </>
            )}
            <Switch checked={policy.pauseWhileWaiting} onCheckedChange={(v) => set({ pauseWhileWaiting: v })} label="Pause the clock while waiting for the customer" />
            <Switch checked={policy.warnManager} onCheckedChange={(v) => set({ warnManager: v })} label="Warn before a deadline passes" hint="Managers and the assignee are told when a ticket gets inside its warning time, and again if the deadline is missed." />
            {policy.warnManager && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="escalation">Escalation contact</Label>
                <Select id="escalation" value={policy.escalationContactId ?? ""} onChange={(e) => set({ escalationContactId: e.target.value || null })} aria-invalid={!!fields.escalationContactId}>
                  <option value="">Nobody extra (Managers and the assignee only)</option>
                  {members.data?.filter((m) => m.status === "ACTIVE").map((m) => <option key={m.id} value={m.id}>{m.name ?? m.email}</option>)}
                </Select>
                <FieldError message={fields.escalationContactId} />
                <p className="text-sm text-muted-foreground">This person is also told about warnings and missed deadlines, and about tickets nobody owns.</p>
              </div>
            )}
            {save.isError && !Object.keys(fields).length && <ErrorBanner title="Could not save." message={save.error.message} />}
            {save.isSuccess && <SuccessBanner>Deadlines saved. They apply to new and open tickets.</SuccessBanner>}
            <div><Button disabled={save.isPending} onClick={() => save.mutate(policy)}>{save.isPending ? "Saving…" : "Save deadlines"}</Button></div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Content({ workspaceId }: { workspaceId: string }) {
  const deadlines = useDeadlines(workspaceId);
  if (deadlines.isPending) return <Skeleton className="h-96" />;
  if (deadlines.isError) return <ErrorBanner title="Could not load deadlines." message={deadlines.error.message} />;
  return <Form workspaceId={workspaceId} initial={deadlines.data} />;
}

/** /b/<slug>/manager/deadlines */
export function ManagerDeadlines({ slug }: { slug: string }) {
  return (
    <ManagerPage slug={slug} active="deadlines" title="Deadlines" subtitle="Every ticket gets two deadlines from its priority: a first reply and a resolution.">
      {({ business }) => <Content workspaceId={business.id} />}
    </ManagerPage>
  );
}
