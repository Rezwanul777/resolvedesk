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
import { useSettings, useUpdateSettings } from "@/hooks/use-manager";
import { ApiError } from "@/lib/api-client";
import type { BusinessSettings } from "@/types/manager";

const ZONES = ["Asia/Dhaka", "Asia/Kolkata", "Europe/London", "America/New_York", "UTC"];

function Form({ workspaceId, initial }: { workspaceId: string; initial: BusinessSettings }) {
  const update = useUpdateSettings(workspaceId);
  const [s, setS] = useState(initial);
  const fields = update.error instanceof ApiError ? update.error.fields : {};
  const zones = ZONES.includes(s.timeZone) ? ZONES : [s.timeZone, ...ZONES];

  return (
    <Card>
      <CardContent className="flex max-w-xl flex-col gap-5 p-6">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Business name</Label>
          <Input id="name" value={s.name} onChange={(e) => setS({ ...s, name: e.target.value })} aria-invalid={!!fields.name} />
          <FieldError message={fields.name} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="slug">Address name</Label>
          <Input id="slug" value={s.slug} readOnly className="bg-secondary" />
          <p className="text-sm text-muted-foreground">Customers use /b/{s.slug}. It cannot be changed after the business is created.</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tz">Time zone</Label>
          <Select id="tz" value={s.timeZone} onChange={(e) => setS({ ...s, timeZone: e.target.value })}>
            {zones.map((z) => <option key={z}>{z}</option>)}
          </Select>
        </div>
        <hr />
        <Switch checked={s.portalEnabled} onCheckedChange={(v) => setS({ ...s, portalEnabled: v })} label="Customer portal" hint={`Customers can open /b/${s.slug} and send requests. When off, the page shows "not found".`} />
        <Switch checked={s.aiEnabled} onCheckedChange={(v) => setS({ ...s, aiEnabled: v })} label="AI assistance for the support team" hint="Staff see suggestions. Nothing is ever sent or changed without a person clicking." />
        <Switch checked={s.emailOnEveryReply} onCheckedChange={(v) => setS({ ...s, emailOnEveryReply: v })} label="Email customers on every staff reply" hint="Turn off to email only when the status changes." />
        {update.isError && !Object.keys(fields).length && <ErrorBanner title="Could not save." message={update.error.message} />}
        {update.isSuccess && <SuccessBanner>Settings saved.</SuccessBanner>}
        <div>
          <Button disabled={update.isPending} onClick={() => update.mutate({ name: s.name, timeZone: s.timeZone, portalEnabled: s.portalEnabled, aiEnabled: s.aiEnabled, emailOnEveryReply: s.emailOnEveryReply })}>
            {update.isPending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function Content({ workspaceId }: { workspaceId: string }) {
  const settings = useSettings(workspaceId);
  if (settings.isPending) return <Skeleton className="h-96" />;
  if (settings.isError) return <ErrorBanner title="Could not load settings." message={settings.error.message} />;
  return <Form workspaceId={workspaceId} initial={settings.data} />;
}

/** /b/<slug>/manager/settings */
export function ManagerSettings({ slug }: { slug: string }) {
  return (
    <ManagerPage slug={slug} active="settings" title="Business settings" subtitle="The basics of your business.">
      {({ business }) => <Content workspaceId={business.id} />}
    </ManagerPage>
  );
}