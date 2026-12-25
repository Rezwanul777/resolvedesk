
"use client";

import { useState, type FormEvent } from "react";
import { useRequireUser } from "@/hooks/use-require-user";
import {
  useManagedWorkspaces,
  useManagerWorkspaceSettings,
  useSaveManagerWorkspaceSettings,
} from "@/hooks/use-manager-settings";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { ManagerWorkspaceSettings } from "@/lib/manager-settings-api";

export default function ManagerSettingsPage() {
  const auth = useRequireUser();
  const canManage = ["MANAGER", "WORKSPACE_ADMIN", "ADMIN"].includes(auth.user?.role ?? "");
  const workspaces = useManagedWorkspaces(!auth.isPending && canManage);
  const [selectedId, setSelectedId] = useState("");
  const selectedWorkspace =
    workspaces.data?.find((workspace) => workspace.id === selectedId) ?? workspaces.data?.[0];
  const settings = useManagerWorkspaceSettings(
    selectedWorkspace?.id,
    !auth.isPending && canManage,
  );

  if (auth.isPending) {
    return <div className="h-48 animate-pulse rounded-2xl bg-slate-100" aria-label="Checking account" />;
  }

  if (!auth.user) {
    return <p role="status">Redirecting to sign in…</p>;
  }

  if (!canManage) {
    return (
      <Card>
        <CardContent className="p-6" role="alert">
          Only workspace managers can change workspace settings.
        </CardContent>
      </Card>
    );
  }

  if (workspaces.isPending) {
    return <div className="h-48 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading workspaces" />;
  }

  if (workspaces.isError) {
    return <p role="alert" className="text-sm text-destructive">Could not load workspaces. {workspaces.error.message}</p>;
  }

  if (workspaces.data.length === 0) {
    return (
      <Card>
        <CardContent className="p-6" role="status">
          You do not have a managed workspace to configure.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-7">
      <header>
        <h1 className="text-2xl font-bold text-slate-950">Workspace Settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage workspace information and notification preferences.
        </p>
      </header>
      <div className="max-w-sm space-y-2">
        <Label htmlFor="workspace">Workspace</Label>
        <Select
          id="workspace"
          value={selectedWorkspace?.id ?? ""}
          onChange={(event) => setSelectedId(event.target.value)}
        >
          {workspaces.data.map((workspace) => (
            <option key={workspace.id} value={workspace.id}>{workspace.name}</option>
          ))}
        </Select>
      </div>
      {settings.isPending ? (
        <div className="h-96 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading settings" />
      ) : settings.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Could not load settings. {settings.error.message}
        </p>
      ) : (
        <SettingsForm
          key={settings.data.id}
          workspaceId={settings.data.id}
          initial={settings.data}
        />
      )}
    </div>
  );
}

type SettingsDraft = {
  name: string;
  supportEmail: string;
  website: string;
  emailAlerts: boolean;
  slaAlerts: boolean;
  ticketAlerts: boolean;
};

function toDraft(settings: ManagerWorkspaceSettings): SettingsDraft {
  return {
    name: settings.name,
    supportEmail: settings.supportEmail ?? "",
    website: settings.website ?? "",
    emailAlerts: settings.emailAlerts,
    slaAlerts: settings.slaAlerts,
    ticketAlerts: settings.ticketAlerts,
  };
}

function SettingsForm({
  workspaceId,
  initial,
}: {
  workspaceId: string;
  initial: ManagerWorkspaceSettings;
}) {
  const [form, setForm] = useState(() => toDraft(initial));
  const save = useSaveManagerWorkspaceSettings(workspaceId);

  function setField<K extends keyof SettingsDraft>(key: K, value: SettingsDraft[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    save.reset();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate({
      ...form,
      name: form.name.trim(),
      supportEmail: form.supportEmail.trim() || null,
      website: form.website.trim() || null,
    });
  }

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Card className="rounded-2xl border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base font-bold">Workspace Information</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="workspace-name">Workspace Name</Label>
              <Input
                id="workspace-name"
                value={form.name}
                onChange={(event) => setField("name", event.target.value)}
                required
                maxLength={120}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="support-email">Support Email</Label>
              <Input
                id="support-email"
                type="email"
                value={form.supportEmail}
                onChange={(event) => setField("supportEmail", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="workspace-website">Workspace Website</Label>
              <Input
                id="workspace-website"
                type="url"
                value={form.website}
                onChange={(event) => setField("website", event.target.value)}
                placeholder="https://example.com"
              />
            </div>
            {save.isError && <p role="alert" className="text-sm text-destructive">{save.error.message}</p>}
            {save.isSuccess && <p role="status" className="text-sm text-emerald-700">Settings saved.</p>}
            <Button type="submit" disabled={save.isPending} className="bg-blue-950 hover:bg-blue-900">
              {save.isPending ? "Saving…" : "Save Changes"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base font-bold">Notification Preferences</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <Preference
            label="Email Notifications"
            description="Receive workspace updates by email."
            checked={form.emailAlerts}
            onChange={(value) => setField("emailAlerts", value)}
          />
          <Preference
            label="SLA Alerts"
            description="Get notified about SLA risks and breaches."
            checked={form.slaAlerts}
            onChange={(value) => setField("slaAlerts", value)}
          />
          <Preference
            label="Ticket Updates"
            description="Receive notifications about ticket changes."
            checked={form.ticketAlerts}
            onChange={(value) => setField("ticketAlerts", value)}
          />
          <p className="border-t border-slate-100 pt-4 text-xs text-slate-500">
            Save Changes to persist your notification preferences.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function Preference({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <Switch
      checked={checked}
      onCheckedChange={onChange}
      label={label}
      hint={description}
    />
  );
}
