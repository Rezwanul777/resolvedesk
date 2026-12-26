
import Link from "next/link";
import { ArrowLeft, Clock3, UserRound, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Props = {
  title: string;
  description: string;
  id: string;
  type: string;
};

export default function ManagerDetailPage({
  title,
  description,
  id,
  type,
}: Props) {
  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">{title}</h1>
          <p className="mt-1 text-sm text-slate-600">{description}</p>
        </div>
        <Button asChild variant="outline">
          <Link href="../">
            <ArrowLeft className="mr-2 size-4" />
            Back
          </Link>
        </Button>
      </header>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="rounded-2xl border-slate-200 shadow-sm lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="text-lg font-extrabold text-slate-950">
                {type} Information
              </CardTitle>
              <Badge className="bg-blue-950 text-white hover:bg-blue-900">
                {id}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Record ID
              </p>
              <p className="mt-2 text-lg font-bold text-slate-950">{id}</p>
            </div>

            <div>
              <h3 className="font-bold text-slate-900">Overview</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                This is the {type.toLowerCase()} detail view. Connect this
                section to your backend API to display the actual record.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4">
                <UserRound className="size-5 text-blue-950" />
                <p className="mt-3 text-xs text-slate-500">Assigned / Owner</p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  Not assigned
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <Clock3 className="size-5 text-blue-950" />
                <p className="mt-3 text-xs text-slate-500">Last updated</p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  Awaiting API data
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-extrabold text-slate-950">
              Quick Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-blue-50 text-blue-950">
                <FileText size={19} />
              </div>
              <div>
                <p className="text-xs text-slate-500">Record type</p>
                <p className="text-sm font-bold text-slate-900">{type}</p>
              </div>
            </div>
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs leading-5 text-slate-500">
                Real record information, permissions and available actions
                should be loaded from the server.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
