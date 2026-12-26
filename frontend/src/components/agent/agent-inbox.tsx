"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Inbox, Search } from "lucide-react";

import { PriorityBadge } from "@/components/agent/priority-badge";
import { StaffGate } from "@/components/agent/staff-gate";
import { StatusBadge } from "@/components/tickets/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useStaffMembers, useStaffTickets } from "@/hooks/use-agent";
import { useCategories } from "@/hooks/use-tickets";
import { DEADLINE_LABEL_TEXT, deadlineLabel, type NextDue } from "@/types/ai";
import { cn } from "@/lib/utils";
import type { InboxView } from "@/types/agent";
import {
  PRIORITY_LABEL,
  PRIORITY_ORDER,
  STAFF_STATUS_LABEL,
  STATUS_ORDER,
} from "@/types/ticket";

const PAGE_SIZE = 10;

/** "Due soon, in 40 min" with an icon-free text label, so colour is never the only signal. */
function NextDueText({ due }: { due: NextDue | null }) {
  const [now] = useState(() => Date.now());
  if (!due) return <span className="text-sm text-muted-foreground">No deadline running</span>;
  const label = deadlineLabel(due.dueAt, due.warnMinutes, now);
  const mins = Math.abs(Math.round((new Date(due.dueAt).getTime() - now) / 60_000));
  const span = mins < 60 ? `${mins} min` : mins < 1440 ? `${Math.floor(mins / 60)} h` : `${Math.floor(mins / 1440)} d`;
  return (
    <span className={cn("text-sm font-semibold", label === "OVERDUE" ? "text-red-700" : label === "DUE_SOON" ? "text-amber-800" : "text-muted-foreground")}>
      {due.kind === "FIRST_REPLY" ? "First reply" : "Resolution"}: {DEADLINE_LABEL_TEXT[label]}
      {label === "OVERDUE" ? ` by ${span}` : `, ${span} left`}
    </span>
  );
}
const VIEWS: { value: InboxView; label: string }[] = [
  { value: "all", label: "All tickets" },
  { value: "unassigned", label: "Unassigned" },
  { value: "mine", label: "Assigned to me" },
];

function Inbox_({ slug, workspaceId, businessName }: { slug: string; workspaceId: string; businessName: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  // Filters live in the address bar, so a refresh or a shared link keeps them.
  const view = VIEWS.find((v) => v.value === params.get("view"))?.value ?? "all";
  const status = STATUS_ORDER.find((s) => s === params.get("status"));
  const priority = PRIORITY_ORDER.find((p) => p === params.get("priority"));
  const categoryId = params.get("category") ?? undefined;
  const assigneeId = params.get("owner") ?? undefined;
  const search = params.get("q") ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const tickets = useStaffTickets(workspaceId, { page, limit: PAGE_SIZE, view, status, priority, categoryId, assigneeId, search: search || undefined });
  const categories = useCategories(workspaceId);
  const staff = useStaffMembers(workspaceId);

  function go(next: Record<string, string | number | undefined>) {
    const sp = new URLSearchParams(params.toString());
    const resetPage = !("page" in next);
    for (const [key, value] of Object.entries(next)) {
      if (value === undefined || value === "" || (key === "page" && value === 1) || (key === "view" && value === "all")) {
        sp.delete(key);
      } else sp.set(key, String(value));
    }
    if (resetPage) sp.delete("page");
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }

  const filtered = !!status || !!priority || !!search || !!categoryId || !!assigneeId;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm font-semibold text-muted-foreground">{businessName}</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[30px] font-bold leading-tight">Agent inbox</h1>
          <Link href={`/b/${slug}/agent/articles`} className="text-[15px] font-semibold text-primary hover:underline">Help articles</Link>
        </div>
      </div>

      <div role="tablist" aria-label="Ticket views" className="flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <button
            key={v.value}
            role="tab"
            aria-selected={view === v.value}
            onClick={() => go({ view: v.value })}
            className={cn(
              "h-10 cursor-pointer rounded-md border px-4 text-sm font-semibold",
              view === v.value ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-secondary",
            )}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <form
          role="search"
          className="flex flex-1 basis-64 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            go({ q: String(new FormData(e.currentTarget).get("q") ?? "").trim() });
          }}
        >
          <Input key={search} name="q" defaultValue={search} placeholder="Search by reference or subject" aria-label="Search by reference or subject" />
          <Button type="submit" variant="outline" size="icon" aria-label="Search">
            <Search className="size-4" aria-hidden="true" />
          </Button>
        </form>
        <Select aria-label="Filter by status" className="w-48" value={status ?? ""} onChange={(e) => go({ status: e.target.value })}>
          <option value="">All statuses</option>
          {STATUS_ORDER.map((s) => (
            <option key={s} value={s}>{STAFF_STATUS_LABEL[s]}</option>
          ))}
        </Select>
        <Select aria-label="Filter by priority" className="w-44" value={priority ?? ""} onChange={(e) => go({ priority: e.target.value })}>
          <option value="">All priorities</option>
          {PRIORITY_ORDER.map((p) => (
            <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>
          ))}
        </Select>
        <Select aria-label="Filter by category" className="w-44" value={categoryId ?? ""} onChange={(e) => go({ category: e.target.value })}>
          <option value="">All categories</option>
          {(categories.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
        <Select aria-label="Filter by owner" className="w-44" value={assigneeId ?? ""} onChange={(e) => go({ owner: e.target.value })}>
          <option value="">Any owner</option>
          {(staff.data ?? []).map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </Select>
        {filtered && (
          <Button variant="ghost" onClick={() => go({ status: "", priority: "", q: "", category: "", owner: "" })}>
            Clear filters
          </Button>
        )}
      </div>

      {tickets.isPending ? (
        <div className="h-40 animate-pulse rounded-xl bg-secondary" aria-label="Loading" />
      ) : tickets.isError ? (
        <p role="alert" className="text-destructive">
          Could not load tickets. {tickets.error.message}{" "}
          <button className="font-semibold underline" onClick={() => tickets.refetch()}>Retry</button>
        </p>
      ) : tickets.data.data.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3 p-6">
            <span className="flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <Inbox className="size-5" aria-hidden="true" />
            </span>
            <h2 className="text-xl font-bold">{filtered || view !== "all" ? "No tickets match" : "No tickets yet"}</h2>
            <p className="text-[15px] text-muted-foreground">
              {filtered || view !== "all" ? "Try another view or clear the filters." : "New customer requests will appear here."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardContent className="p-0">
              <ul className="divide-y">
                {tickets.data.data.map((t) => (
                  <li key={t.id}>
                    <Link href={`/b/${slug}/agent/tickets/${t.id}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 hover:bg-secondary">
                      <div className="min-w-0 flex-1 basis-64">
                        <div className="text-sm font-semibold text-muted-foreground">
                          {t.ref} · {t.requester.name}
                        </div>
                        <div className="truncate text-[15px] font-semibold">{t.subject}</div>
                        <div className="text-sm text-muted-foreground">
                          {t.assignee ? `Assigned to ${t.assignee.name}` : "Unassigned"} · Updated{" "}
                          {new Date(t.lastActivityAt).toLocaleDateString()}
                        </div>
                        {(t.status !== "RESOLVED" && t.status !== "CLOSED") && <NextDueText due={t.nextDue} />}
                      </div>
                      <div className="flex items-center gap-2">
                        <PriorityBadge priority={t.priority} />
                        <StatusBadge status={t.status} audience="staff" />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <nav aria-label="Pages" className="flex items-center justify-between gap-3">
            <span className="text-sm text-muted-foreground">
              Page {tickets.data.meta.page} of {tickets.data.meta.totalPages} ({tickets.data.meta.total}{" "}
              {tickets.data.meta.total === 1 ? "ticket" : "tickets"})
            </span>
            <div className="flex gap-2">
              <Button variant="outline" disabled={tickets.data.meta.page <= 1} onClick={() => go({ page: tickets.data.meta.page - 1 })}>
                Previous
              </Button>
              <Button variant="outline" disabled={tickets.data.meta.page >= tickets.data.meta.totalPages} onClick={() => go({ page: tickets.data.meta.page + 1 })}>
                Next
              </Button>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}

/** /b/<slug>/agent */
export function AgentInbox({ slug }: { slug: string }) {
  return (
    <StaffGate slug={slug}>
      {({ business }) => <Inbox_ slug={slug} workspaceId={business.id} businessName={business.name} />}
    </StaffGate>
  );
}
