
"use client";

import { useState } from "react";
import { Search, Mail } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import StatusBadge from "@/components/admin/shared/StatusBadge";
import { useAdminUsers } from "@/hooks/use-admin";

export default function TeamTable() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const users = useAdminUsers({ role: "AGENT", search, page, limit: 25 });
  const agents = users.data?.data ?? [];

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-bold text-slate-950">Team Members</h2>
          <p className="mt-1 text-xs font-medium text-slate-500">
            {users.isPending ? "Loading agents…" : `${users.data?.meta.total ?? 0} agents`}
          </p>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search agents..."
            className="border-slate-300 pl-9 text-slate-900"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[950px] text-left text-sm">
          <thead className="bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-5 py-4">Agent</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4">Joined</th>
            </tr>
          </thead>

          <tbody>
            {agents.map((agent) => (
              <tr key={agent.id} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 border border-slate-200">
                      <AvatarFallback className="bg-blue-100 font-bold text-blue-950">
                        {agent.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-bold text-slate-900">{agent.name}</p>
                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                        <Mail className="h-3 w-3" /> {agent.email}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <StatusBadge status={agent.status === "ACTIVE" ? "Active" : agent.status === "BLOCKED" ? "Blocked" : "Deleted"} />
                </td>
                <td className="px-5 py-4 text-slate-600">
                  {new Date(agent.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}

            {users.isError && (
              <tr>
                <td colSpan={3} className="px-5 py-12 text-center text-destructive" role="alert">
                  Could not load agents. {users.error.message}
                </td>
              </tr>
            )}

            {users.isPending && (
              <tr><td colSpan={3} className="px-5 py-12 text-center text-slate-500">Loading agents…</td></tr>
            )}

            {!users.isPending && !users.isError && agents.length === 0 && (
              <tr>
                <td colSpan={3} className="px-5 py-12 text-center text-slate-500">
                  No agents found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {users.data && users.data.meta.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
            Previous
          </Button>
          <span className="text-sm text-slate-600">
            Page {users.data.meta.page} of {users.data.meta.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= users.data.meta.totalPages}
            onClick={() => setPage((value) => value + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
