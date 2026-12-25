
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp } from "lucide-react";

const data = [
  { day: "Mon", opened: 38, resolved: 25 },
  { day: "Tue", opened: 52, resolved: 38 },
  { day: "Wed", opened: 42, resolved: 35 },
  { day: "Thu", opened: 65, resolved: 48 },
  { day: "Fri", opened: 48, resolved: 40 },
  { day: "Sat", opened: 30, resolved: 24 },
  { day: "Sun", opened: 40, resolved: 34 },
];

export default function TicketActivity() {
  const max = 70;

  return (
    <Card className="rounded-xl border-slate-200 bg-white shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-lg font-bold text-slate-950">
            Ticket Activity
          </CardTitle>
          <p className="mt-1 text-sm text-slate-500">
            Weekly ticket overview
          </p>
        </div>

        <div className="flex items-center gap-1 text-sm font-bold text-emerald-700">
          <TrendingUp className="h-4 w-4" />
          12.5%
        </div>
      </CardHeader>

      <CardContent>
        <div className="mb-5 flex flex-wrap gap-5 text-xs font-semibold text-slate-600">
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-800" />
            Opened
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-300" />
            Resolved
          </span>
        </div>

        <div className="flex h-56 items-end justify-between gap-3 border-b border-slate-200 px-2">
          {data.map((item) => (
            <div
              key={item.day}
              className="flex h-full flex-1 items-end justify-center gap-1"
            >
              <div
                title={`Opened: ${item.opened}`}
                className="w-full max-w-7 rounded-t-md bg-blue-900 transition-all hover:bg-blue-700"
                style={{ height: `${(item.opened / max) * 100}%` }}
              />
              <div
                title={`Resolved: ${item.resolved}`}
                className="w-full max-w-7 rounded-t-md bg-sky-300 transition-all hover:bg-sky-400"
                style={{ height: `${(item.resolved / max) * 100}%` }}
              />
            </div>
          ))}
        </div>

        <div className="mt-3 flex justify-between px-2 text-xs font-semibold text-slate-500">
          {data.map((item) => (
            <span key={item.day}>{item.day}</span>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
