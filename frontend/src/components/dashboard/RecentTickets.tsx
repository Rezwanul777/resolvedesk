
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import StatusBadge from "../admin/shared/StatusBadge";
// import StatusBadge from "../shared/StatusBadge";

const tickets = [
  {
    id: "RD-1024",
    subject: "Payment not processing",
    customer: "Sarah Johnson",
    priority: "High",
    status: "Open",
  },
  {
    id: "RD-1023",
    subject: "Unable to update profile",
    customer: "Michael Chen",
    priority: "Medium",
    status: "In Progress",
  },
  {
    id: "RD-1022",
    subject: "Order delivery delay",
    customer: "Emma Wilson",
    priority: "High",
    status: "Pending",
  },
  {
    id: "RD-1021",
    subject: "Refund request",
    customer: "David Miller",
    priority: "Low",
    status: "Resolved",
  },
];

export default function RecentTickets() {
  return (
    <Card className="rounded-xl border-slate-200 bg-white shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-lg font-bold text-slate-950">
            Recent Tickets
          </CardTitle>
          <p className="mt-1 text-sm text-slate-500">
            Latest customer support requests
          </p>
        </div>

        <Button asChild variant="outline" className="border-slate-300 font-bold">
          <Link href="/dashboard/tickets">
            View All <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent className="overflow-x-auto">
        <table className="w-full min-w-[650px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wide text-slate-500">
              <th className="py-3">Ticket</th>
              <th className="py-3">Customer</th>
              <th className="py-3">Priority</th>
              <th className="py-3">Status</th>
            </tr>
          </thead>

          <tbody>
            {tickets.map((ticket) => (
              <tr
                key={ticket.id}
                className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
              >
                <td className="py-4">
                  <p className="font-bold text-blue-900">{ticket.id}</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {ticket.subject}
                  </p>
                </td>
                <td className="py-4 font-medium text-slate-600">
                  {ticket.customer}
                </td>
                <td className="py-4 font-bold text-slate-700">
                  {ticket.priority}
                </td>
                <td className="py-4">
                  <StatusBadge status={ticket.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
