"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Inbox, Plus, Search } from "lucide-react";

import { CustomerGate } from "@/components/tickets/customer-gate";
import { StatusBadge } from "@/components/tickets/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useTickets } from "@/hooks/use-tickets";
import { STATUS_LABEL, STATUS_ORDER, type TicketStatus } from "@/types/ticket";

const PAGE_SIZE = 10;

function List({ slug, workspaceId }: { slug: string; workspaceId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  // The filters live in the address bar, so a refresh or a shared link keeps them.
  const page = Math.max(1, Number(params.get("page")) || 1);
  const status = STATUS_ORDER.find((s) => s === params.get("status"));
  const search = params.get("q") ?? "";
  const tickets = useTickets(workspaceId, { page, limit: PAGE_SIZE, status, search: search || undefined });

  function go(next: { page?: number; status?: string; q?: string }) {
    const sp = new URLSearchParams(params.toString());
    const set = (key: string, value: string | undefined) => (value ? sp.set(key, value) : sp.delete(key));
    if ("status" in next) set("status", next.status);
    if ("q" in next) set("q", next.q);
    set("page", next.page && next.page > 1 ? String(next.page) : undefined);
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }

  const filtered = !!status || !!search;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[30px] font-bold leading-tight">My Tickets</h1>
        <Button asChild>
          <Link href={`/b/${slug}/new`}>
            <Plus className="size-4" aria-hidden="true" /> New request
          </Link>
        </Button>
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
          <Input
            key={search}
            name="q"
            defaultValue={search}
            placeholder="Search by reference or subject"
            aria-label="Search by reference or subject"
          />
          <Button type="submit" variant="outline" size="icon" aria-label="Search">
            <Search className="size-4" aria-hidden="true" />
          </Button>
        </form>
        <Select
          aria-label="Filter by status"
          className="w-52"
          value={status ?? ""}
          onChange={(e) => go({ status: e.target.value })}
        >
          <option value="">All statuses</option>
          {STATUS_ORDER.map((s: TicketStatus) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </Select>
        {filtered && (
          <Button variant="ghost" onClick={() => go({ status: "", q: "" })}>
            Clear filters
          </Button>
        )}
      </div>

      {tickets.isPending ? (
        <div className="h-40 animate-pulse rounded-xl bg-secondary" aria-label="Loading" />
      ) : tickets.isError ? (
        <p role="alert" className="text-destructive">
          Could not load your tickets. {tickets.error.message}{" "}
          <button className="font-semibold underline" onClick={() => tickets.refetch()}>
            Retry
          </button>
        </p>
      ) : tickets.data.data.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3 p-6">
            <span className="flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <Inbox className="size-5" aria-hidden="true" />
            </span>
            <h2 className="text-xl font-bold">{filtered ? "No tickets match" : "No requests yet"}</h2>
            <p className="text-[15px] text-muted-foreground">
              {filtered
                ? "Try a different search or clear the filters."
                : "When you send a request, you can follow it here."}
            </p>
            {!filtered && (
              <Button asChild>
                <Link href={`/b/${slug}/new`}>New request</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardContent className="p-0">
              <ul className="divide-y">
                {tickets.data.data.map((t) => (
                  <li key={t.id}>
                    <Link
                      href={`/b/${slug}/tickets/${t.id}`}
                      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 hover:bg-secondary"
                    >
                      <div className="min-w-0 flex-1 basis-64">
                        <div className="text-sm font-semibold text-muted-foreground">{t.ref}</div>
                        <div className="truncate text-[15px] font-semibold">{t.subject}</div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-muted-foreground">
                          Updated {new Date(t.lastActivityAt).toLocaleDateString()}
                        </span>
                        <StatusBadge status={t.status} />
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
              <Button
                variant="outline"
                disabled={tickets.data.meta.page <= 1}
                onClick={() => go({ page: tickets.data.meta.page - 1 })}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                disabled={tickets.data.meta.page >= tickets.data.meta.totalPages}
                onClick={() => go({ page: tickets.data.meta.page + 1 })}
              >
                Next
              </Button>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}

/** /b/<slug>/tickets */
export function MyTickets({ slug }: { slug: string }) {
  return (
    <CustomerGate slug={slug}>
      {(business) => <List slug={slug} workspaceId={business.id} />}
    </CustomerGate>
  );
}