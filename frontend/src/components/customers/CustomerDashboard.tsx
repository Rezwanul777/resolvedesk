
import Link from "next/link";
import {
  Ticket,
  Clock3,
  CheckCircle2,
  Plus,
  ArrowRight,
  BookOpen,
  MessageCircle,
  Headset,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const stats = [
  { label: "My Tickets", value: "12", icon: Ticket, color: "bg-blue-50 text-blue-950" },
  { label: "In Progress", value: "3", icon: Clock3, color: "bg-amber-50 text-amber-700" },
  { label: "Resolved", value: "8", icon: CheckCircle2, color: "bg-emerald-50 text-emerald-700" },
  { label: "Waiting", value: "1", icon: MessageCircle, color: "bg-violet-50 text-violet-700" },
];

const myTickets = [
  {
    id: "RD-1024",
    subject: "Payment confirmation issue",
    date: "Dec 24, 2026",
    status: "In Progress",
    priority: "High",
  },
  {
    id: "RD-1022",
    subject: "Order delivery delay",
    date: "Dec 22, 2026",
    status: "Resolved",
    priority: "Medium",
  },
  {
    id: "RD-1021",
    subject: "Refund request",
    date: "Dec 20, 2026",
    status: "Waiting",
    priority: "Low",
  },
];

export default function CustomerDashboard() {
  return (
    <div className="space-y-7">
      {/* Welcome */}
      <section className="flex flex-col justify-between gap-5 rounded-2xl bg-blue-950 p-6 text-white md:flex-row md:items-center md:p-8">
        <div>
          <Badge className="border border-white/20 bg-white/10 text-blue-50 hover:bg-white/10">
            Customer Portal
          </Badge>
          <h2 className="mt-4 text-2xl font-extrabold md:text-3xl">
            Hello, Welcome Back!
          </h2>
          <p className="mt-2 max-w-lg text-sm leading-6 text-blue-100">
            Need help with something? Create a support ticket and our team
            will get back to you as soon as possible.
          </p>
        </div>

        <Button
          asChild
          className="shrink-0 bg-white font-bold text-blue-950 hover:bg-blue-50"
        >
          <Link href="/portal/create-ticket">
            <Plus className="mr-2 size-4" />
            Create New Ticket
          </Link>
        </Button>
      </section>

      {/* Statistics */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <Card key={stat.label} className="rounded-2xl border-slate-200 shadow-sm">
              <CardContent className="flex items-center gap-4 p-5">
                <div className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${stat.color}`}>
                  <Icon size={22} />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    {stat.label}
                  </p>
                  <h3 className="mt-1 text-2xl font-extrabold text-slate-950">
                    {stat.value}
                  </h3>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>

      {/* Tickets and quick help */}
      <section className="grid gap-5 xl:grid-cols-3">
        <Card className="overflow-hidden rounded-2xl border-slate-200 shadow-sm xl:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base font-extrabold text-slate-950">
                Recent Tickets
              </CardTitle>
              <p className="mt-1 text-xs text-slate-500">
                Track your latest support requests
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/portal/tickets">View all</Link>
            </Button>
          </CardHeader>

          <CardContent className="overflow-x-auto p-0">
            <table className="w-full min-w-[580px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-4">Ticket</th>
                  <th className="px-6 py-4">Created</th>
                  <th className="px-6 py-4">Priority</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myTickets.map((ticket) => (
                  <tr key={ticket.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <Link
                        href={`/portal/tickets/${ticket.id}`}
                        className="font-bold text-blue-950 hover:underline"
                      >
                        {ticket.id}
                      </Link>
                      <p className="mt-1 text-xs text-slate-500">
                        {ticket.subject}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500">
                      {ticket.date}
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="outline" className="border-slate-200">
                        {ticket.priority}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <Badge
                        variant="outline"
                        className={
                          ticket.status === "Resolved"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : ticket.status === "Waiting"
                              ? "border-amber-200 bg-amber-50 text-amber-700"
                              : "border-blue-200 bg-blue-50 text-blue-700"
                        }
                      >
                        {ticket.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-extrabold text-slate-950">
              Quick Help
            </CardTitle>
            <p className="text-xs text-slate-500">
              Find the support you need
            </p>
          </CardHeader>

          <CardContent className="space-y-3">
            <Link
              href="/portal/create-ticket"
              className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-blue-300 hover:bg-blue-50"
            >
              <div className="flex size-10 items-center justify-center rounded-lg bg-blue-100 text-blue-950">
                <Plus size={19} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900">Create a Ticket</p>
                <p className="text-xs text-slate-500">Get help from our team</p>
              </div>
              <ArrowRight size={16} className="text-slate-400" />
            </Link>

            <Link
              href="/portal/knowledge-base"
              className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-blue-300 hover:bg-blue-50"
            >
              <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <BookOpen size={19} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900">Knowledge Base</p>
                <p className="text-xs text-slate-500">Browse help articles</p>
              </div>
              <ArrowRight size={16} className="text-slate-400" />
            </Link>

            <div className="rounded-xl bg-slate-50 p-4">
              <Headset size={23} className="text-blue-950" />
              <p className="mt-3 text-sm font-bold text-slate-900">
                Still need assistance?
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Submit a ticket and our support team will assist you.
              </p>
              <Link
                href="/portal/create-ticket"
                className="mt-3 inline-flex items-center text-xs font-bold text-blue-950 hover:underline"
              >
                Contact Support <ArrowRight className="ml-1 size-3" />
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Support notice */}
      <div className="flex flex-col gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-5 sm:flex-row sm:items-center">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-950">
          <MessageCircle size={20} />
        </div>
        <div>
          <p className="text-sm font-bold text-blue-950">
            Your support matters to us
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-600">
            You can reply to your open tickets anytime to continue the conversation.
          </p>
        </div>
      </div>
    </div>
  );
}
