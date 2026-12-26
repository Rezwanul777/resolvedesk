
"use client";

import { useState } from "react";
import { Search, Mail } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import StatusBadge from "@/components/admin/shared/StatusBadge";
import { useAdminUsers } from "@/hooks/use-admin";

export default function CustomersTable() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const users = useAdminUsers({ role: "CUSTOMER", search, page, limit: 25 });
  const customers = users.data?.data ?? [];

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-bold text-slate-950">Customer Directory</h2>
          <p className="mt-1 text-xs font-medium text-slate-500">
            {users.isPending ? "Loading customers…" : `${users.data?.meta.total ?? 0} customers found`}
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
            placeholder="Search customers..."
            className="border-slate-300 pl-9 text-slate-900"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-5 py-4">Customer</th>
              <th className="px-5 py-4">Joined Date</th>
              <th className="px-5 py-4">Status</th>
            </tr>
          </thead>

          <tbody>
            {customers.map((customer) => (
              <tr key={customer.id} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 border border-slate-200">
                      <AvatarFallback className="bg-blue-100 font-bold text-blue-950">
                        {customer.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-bold text-slate-900">{customer.name}</p>
                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                        <Mail className="h-3 w-3" /> {customer.email}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4 text-slate-600">{new Date(customer.createdAt).toLocaleDateString()}</td>
                <td className="px-5 py-4">
                  <StatusBadge status={customer.status === "ACTIVE" ? "Active" : customer.status === "BLOCKED" ? "Blocked" : "Deleted"} />
                </td>
              </tr>
            ))}

            {users.isError && (
              <tr>
                <td colSpan={3} className="px-5 py-12 text-center text-destructive" role="alert">
                  Could not load customers. {users.error.message}
                </td>
              </tr>
            )}

            {users.isPending && (
              <tr><td colSpan={3} className="px-5 py-12 text-center text-slate-500">Loading customers…</td></tr>
            )}

            {!users.isPending && !users.isError && customers.length === 0 && (
              <tr>
                <td colSpan={3} className="px-5 py-12 text-center text-slate-500">
                  No customers found.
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
