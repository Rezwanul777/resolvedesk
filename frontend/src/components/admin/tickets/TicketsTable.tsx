
"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal, Eye } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import StatusBadge from "../shared/StatusBadge";

const tickets = [
  { id: "RD-1024", subject: "Payment not processing", customer: "Sarah Johnson", category: "Billing", priority: "High", agent: "Alex Morgan", status: "Open", date: "Dec 24, 2026" },
  { id: "RD-1023", subject: "Unable to update profile", customer: "Michael Chen", category: "Account", priority: "Medium", agent: "John Smith", status: "In Progress", date: "Dec 24, 2026" },
  { id: "RD-1022", subject: "Order delivery delay", customer: "Emma Wilson", category: "Delivery", priority: "High", agent: "Alex Morgan", status: "Pending", date: "Dec 23, 2026" },
  { id: "RD-1021", subject: "Refund request", customer: "David Miller", category: "Billing", priority: "Low", agent: "Sophia Lee", status: "Resolved", date: "Dec 23, 2026" },
  { id: "RD-1020", subject: "App login issue", customer: "Olivia Brown", category: "Technical", priority: "Urgent", agent: "Unassigned", status: "Open", date: "Dec 22, 2026" },
  { id: "RD-1019", subject: "Subscription cancellation", customer: "Noah Davis", category: "Billing", priority: "Medium", agent: "John Smith", status: "Closed", date: "Dec 22, 2026" },
];

const priorityStyles: Record<string, string> = {
  Urgent: "bg-rose-100 text-rose-800",
  High: "bg-orange-100 text-orange-800",
  Medium: "bg-amber-100 text-amber-800",
  Low: "bg-slate-100 text-slate-700",
};

export default function TicketsTable() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");

  const filteredTickets = tickets.filter((ticket) => {
    const matchesSearch = [
      ticket.id,
      ticket.subject,
      ticket.customer,
      ticket.agent,
    ].join(" ").toLowerCase().includes(search.toLowerCase());

    const matchesStatus = status === "All" || ticket.status === status;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            placeholder="Search ticket, customer or agent..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border-slate-300 pl-9 text-slate-900 placeholder:text-slate-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-slate-600" />
          {["All", "Open", "In Progress", "Pending", "Resolved", "Closed"].map((item) => (
            <Button
              key={item}
              size="sm"
              variant={status === item ? "default" : "outline"}
              onClick={() => setStatus(item)}
              className={
                status === item
                  ? "bg-blue-950 font-semibold text-white hover:bg-blue-900"
                  : "border-slate-300 font-semibold text-slate-700"
              }
            >
              {item}
            </Button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="font-bold text-slate-950">All Support Tickets</h2>
            <p className="mt-1 text-xs font-medium text-slate-500">
              {filteredTickets.length} tickets found
            </p>
          </div>
          <Button variant="outline" size="sm" className="border-slate-300 font-semibold">
            Export
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead className="bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-5 py-4">Ticket</th>
                <th className="px-5 py-4">Customer</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Priority</th>
                <th className="px-5 py-4">Assigned Agent</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Created</th>
                <th className="px-5 py-4">Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredTickets.map((ticket) => (
                <tr key={ticket.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <p className="font-bold text-blue-950">{ticket.id}</p>
                    <p className="mt-1 max-w-[180px] truncate font-medium text-slate-600">
                      {ticket.subject}
                    </p>
                  </td>
                  <td className="px-5 py-4 font-semibold text-slate-800">{ticket.customer}</td>
                  <td className="px-5 py-4 text-slate-600">{ticket.category}</td>
                  <td className="px-5 py-4">
                    <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${priorityStyles[ticket.priority]}`}>
                      {ticket.priority}
                    </span>
                  </td>
                  <td className="px-5 py-4 font-medium text-slate-700">{ticket.agent}</td>
                  <td className="px-5 py-4"><StatusBadge status={ticket.status} /></td>
                  <td className="px-5 py-4 text-slate-600">{ticket.date}</td>
                  <td className="px-5 py-4">
                    <Button asChild size="icon" variant="ghost" className="text-blue-950 hover:bg-blue-50">
                      <Link href={`/dashboard/tickets/${ticket.id}`} aria-label={`View ${ticket.id}`}>
                        <Eye className="h-4 w-4" />
                      </Link>
                    </Button>
                  </td>
                </tr>
              ))}

              {filteredTickets.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center font-medium text-slate-500">
                    No tickets found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
