
import Link from "next/link";
import { ArrowLeft, Calendar, Clock, User, Tag, Building2 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import StatusBadge from "../shared/StatusBadge";

export default function TicketDetailsInfo({
  ticketId,
}: {
  ticketId: string;
}) {
  return (
    <div className="space-y-5">
      <div>
        <Button asChild variant="ghost" className="-ml-3 mb-4 text-slate-600">
          <Link href="/dashboard/tickets">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Tickets
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-blue-950">{ticketId}</span>
          <StatusBadge status="Open" />
          <span className="rounded-md bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800">
            High Priority
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-950">
          Payment not processing
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          The customer completed the payment transaction, but the order is
          still showing as unpaid in their account.
        </p>
      </div>

      <Card className="rounded-xl border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base font-bold text-slate-950">
            Ticket Information
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-5">
          <Info icon={Tag} label="Category" value="Billing & Payments" />
          <Info icon={Calendar} label="Created" value="December 24, 2026" />
          <Info icon={Clock} label="Last Updated" value="Today, 10:50 AM" />

          <div className="border-t border-slate-100 pt-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
              Customer
            </p>
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarFallback className="bg-blue-100 font-bold text-blue-950">
                  SJ
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-bold text-slate-950">
                  Sarah Johnson
                </p>
                <p className="text-xs text-slate-500">sarah@example.com</p>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
              Assigned Agent
            </p>
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarFallback className="bg-indigo-100 font-bold text-indigo-950">
                  AM
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-bold text-slate-950">
                  Alex Morgan
                </p>
                <p className="text-xs text-slate-500">Senior Support Agent</p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
              SLA Deadline
            </p>
            <p className="mt-2 text-xl font-extrabold text-amber-950">
              02h 35m
            </p>
            <p className="mt-1 text-xs text-amber-800">
              Demo countdown — connect to server-side SLA data.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Info({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="rounded-lg bg-slate-100 p-2 text-slate-700">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="text-sm font-bold text-slate-900">{value}</p>
      </div>
    </div>
  );
}
