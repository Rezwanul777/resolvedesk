"use client";

import Link from "next/link";

import { PriorityBadge } from "@/components/agent/priority-badge";
import { ErrorBanner, Skeleton } from "@/components/manager/bits";
import { ManagerPage } from "@/components/manager/manager-page";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useDecidePriorityRequest, usePriorityRequests } from "@/hooks/use-agent";
import { timeAgo } from "@/lib/time-ago";
import { formatMinutes } from "@/types/manager";

/** Priority changes that agents asked for. A Manager confirms or rejects each one. */
export function ManagerApprovals({ slug }: { slug: string }) {
  return (
    <ManagerPage slug={slug} active="approvals" title="Priority approvals" subtitle="Agents ask here before a ticket's priority changes. Nothing changes until you decide.">
      {({ business }) => <Inner slug={slug} workspaceId={business.id} />}
    </ManagerPage>
  );
}

function Inner({ slug, workspaceId }: { slug: string; workspaceId: string }) {
  const list = usePriorityRequests(workspaceId);
  const decide = useDecidePriorityRequest(workspaceId);

  if (list.isPending) return <Skeleton />;
  if (list.isError) return <ErrorBanner title="Could not load the requests." message={list.error.message} />;
  if (list.data.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-[15px] text-muted-foreground">No priority changes are waiting for you.</CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {decide.isError && <ErrorBanner title="That did not work." message={decide.error.message} />}
      {list.data.map((r) => (
        <Card key={r.id}>
          <CardContent className="flex flex-col gap-2.5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link href={`/b/${slug}/agent/tickets/${r.ticketId}`} className="font-semibold hover:underline">
                {r.ticketRef}: {r.subject}
              </Link>
              <span className="text-sm text-muted-foreground">
                {r.requestedBy} asked {timeAgo(r.requestedAt)}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <PriorityBadge priority={r.currentPriority} /> <span aria-hidden="true">→</span> <PriorityBadge priority={r.requestedPriority} />
            </div>
            <p className="text-[15px]">{r.reason}</p>
            <p className="text-sm text-muted-foreground">
              Deadlines now: first reply {formatMinutes(r.original.firstReplyMinutes)}, solution {formatMinutes(r.original.resolveMinutes)}. If you confirm:{" "}
              {formatMinutes(r.requested.firstReplyMinutes)} and {formatMinutes(r.requested.resolveMinutes)}.
            </p>
            <div className="flex gap-2">
              <Button size="sm" disabled={decide.isPending} onClick={() => decide.mutate({ id: r.id, decision: "confirm" })}>
                Confirm change
              </Button>
              <Button size="sm" variant="outline" disabled={decide.isPending} onClick={() => decide.mutate({ id: r.id, decision: "reject" })}>
                Reject
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
