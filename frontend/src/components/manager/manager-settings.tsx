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
import { useBilling } from "@/hooks/use-payments";
import { Badge } from "@/components/ui/badge";
import { formatTaka, PAYMENT_STATUS_LABEL } from "@/types/payment";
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
  return (
    <div className="flex flex-col gap-6">
      <Form workspaceId={workspaceId} initial={settings.data} />
      <BillingCard workspaceId={workspaceId} />
    </div>
  );
}

/** The one-time setup fee: paid, waiting, or none (created by ResolveDesk's own team). */
function BillingCard({ workspaceId }: { workspaceId: string }) {
  const billing = useBilling(workspaceId);
  if (billing.isPending) return <Skeleton className="h-28" />;
  if (billing.isError) return <ErrorBanner title="Could not load billing." message={billing.error.message} />;
  const { required, payment } = billing.data;
  return (
    <Card>
      <CardContent className="flex max-w-xl flex-col gap-2 p-6">
        <h2 className="text-lg font-bold">Setup fee</h2>
        {!required || !payment ? (
          <p className="text-[15px] text-muted-foreground">
            {required ? "The setup fee has not been paid yet." : "No setup fee. ResolveDesk set this business up for you."} There are no plans and no limits.
          </p>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <Badge variant={payment.status === "SUCCEEDED" ? "success" : payment.status === "PENDING" ? "warning" : "danger"}>{PAYMENT_STATUS_LABEL[payment.status]}</Badge>
              <span className="text-[15px]">{formatTaka(payment.amount)} with bKash, one time</span>
            </div>
            {payment.status === "SUCCEEDED" && payment.paidAt && (
              <p className="text-sm text-muted-foreground">Paid on {new Date(payment.paidAt).toLocaleDateString()}. bKash transaction number: {payment.trxId}</p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

/** /b/<slug>/manager/settings */
export function ManagerSettings({ slug }: { slug: string }) {
  return (
    <ManagerPage slug={slug} active="settings" title="Business settings" subtitle="The basics of your business.">
      {({ business }) => <Content workspaceId={business.id} />}
    </ManagerPage>
  );
}
