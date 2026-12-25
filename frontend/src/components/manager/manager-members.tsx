"use client";

import { useState } from "react";

import { ErrorBanner, FieldError, Skeleton, SuccessBanner } from "@/components/manager/bits";
import { ManagerPage } from "@/components/manager/manager-page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useChangeMemberRole, useInviteMember, useMembers, useRemoveMember, useResendInvite } from "@/hooks/use-manager";
import { USE_MOCK_API } from "@/lib/auth-api";
import { ApiError } from "@/lib/api-client";
import type { MemberRow, StaffRole } from "@/types/manager";

const ROLE_LABEL: Record<StaffRole, string> = { AGENT: "Agent", MANAGER: "Manager" };

function Content({ workspaceId }: { workspaceId: string }) {
  const members = useMembers(workspaceId);
  const invite = useInviteMember(workspaceId);
  const changeRole = useChangeMemberRole(workspaceId);
  const remove = useRemoveMember(workspaceId);
  const resend = useResendInvite(workspaceId);

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffRole>("AGENT");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [notice, setNotice] = useState<MemberRow | null>(null);

  const actionError = [changeRole, remove, resend].find((m) => m.isError)?.error;
  const emailError = invite.error instanceof ApiError ? invite.error.fields.email : undefined;

  function onInvite(e: React.FormEvent) {
    e.preventDefault();
    invite.mutate(
      { email, role },
      {
        onSuccess: (row) => {
          setNotice(row);
          setEmail("");
        },
      },
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {actionError && <ErrorBanner title="That did not work." message={actionError.message} />}

      {members.isPending ? (
        <Skeleton />
      ) : members.isError ? (
        <ErrorBanner title="Could not load the team." message={members.error.message} />
      ) : (
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-left text-[15px]">
              <thead className="border-b text-sm text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Name</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Email</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Role</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {members.data.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3.5 font-semibold">{m.name ?? "Not joined yet"}</td>
                    <td className="px-4 py-3.5">{m.email}</td>
                    <td className="px-4 py-3.5">
                      <Select
                        aria-label={`Role of ${m.name ?? m.email}`}
                        className="h-10 w-36"
                        value={m.role}
                        disabled={changeRole.isPending}
                        onChange={(e) => changeRole.mutate({ memberId: m.id, role: e.target.value as StaffRole })}
                      >
                        <option value="AGENT">{ROLE_LABEL.AGENT}</option>
                        <option value="MANAGER">{ROLE_LABEL.MANAGER}</option>
                      </Select>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={m.status === "ACTIVE" ? "success" : "warning"}>{m.status === "ACTIVE" ? "Active" : "Invited"}</Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                        {m.status === "INVITED" && (
                          <Button variant="outline" size="sm" disabled={resend.isPending} onClick={() => resend.mutate(m.id, { onSuccess: setNotice })}>
                            Resend invite
                          </Button>
                        )}
                        {confirmId === m.id ? (
                          <>
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={remove.isPending}
                              onClick={() => remove.mutate(m.id, { onSettled: () => setConfirmId(null) })}
                            >
                              Yes, remove
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setConfirmId(null)}>Cancel</Button>
                          </>
                        ) : (
                          <Button variant="outline" size="sm" onClick={() => setConfirmId(m.id)}>Remove</Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
      <p className="-mt-3 text-sm text-muted-foreground">
        Removing someone takes them off the team and unassigns their open tickets. They stay a customer.
      </p>

      <div>
        <h2 className="mb-3 text-lg font-bold">Invite someone</h2>
        <Card>
          <CardContent className="p-5">
            <form noValidate onSubmit={onInvite} className="grid max-w-2xl items-start gap-4 sm:grid-cols-[1fr_170px_auto]">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="invite-email">Email address</Label>
                <Input id="invite-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" aria-invalid={!!emailError} />
                <FieldError message={emailError} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="invite-role">Role</Label>
                <Select id="invite-role" value={role} onChange={(e) => setRole(e.target.value as StaffRole)}>
                  <option value="AGENT">Agent</option>
                  <option value="MANAGER">Manager</option>
                </Select>
              </div>
              <Button type="submit" className="sm:mt-6.5" disabled={invite.isPending}>
                {invite.isPending ? "Sending…" : "Send invite"}
              </Button>
            </form>
            {invite.isError && !emailError && <div className="mt-4"><ErrorBanner title="Could not invite." message={invite.error.message} /></div>}
            {notice && (
              <div className="mt-4">
                <SuccessBanner>
                  {notice.status === "ACTIVE"
                    ? `${notice.name ?? notice.email} already has an account and is now on the team.`
                    : `Invitation sent to ${notice.email}.`}
                  {USE_MOCK_API && notice.inviteLink && (
                    <>
                      {" "}Demo mode: no email is sent. The invite link is <code className="rounded bg-white px-1.5 py-0.5">{notice.inviteLink}</code>
                    </>
                  )}
                </SuccessBanner>
              </div>
            )}
            <p className="mt-3 text-sm text-muted-foreground">
              If the person already has an account they join at once. Otherwise they get an email with a link.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/** /b/<slug>/manager/members */
export function ManagerMembers({ slug }: { slug: string }) {
  return (
    <ManagerPage slug={slug} active="members" title="Team members" subtitle="Agents answer tickets. Managers also set the business up.">
      {({ business }) => <Content workspaceId={business.id} />}
    </ManagerPage>
  );
}