
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const slaItems = [
  { label: "Within SLA", value: 94, color: "[&>div]:bg-emerald-600" },
  { label: "At Risk", value: 4, color: "[&>div]:bg-amber-500" },
  { label: "Breached", value: 2, color: "[&>div]:bg-rose-600" },
];

export default function SlaOverview() {
  return (
    <Card className="rounded-xl border-slate-200 bg-white shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg font-bold text-slate-950">
          SLA Performance
        </CardTitle>
        <p className="text-sm text-slate-500">
          Current service level status
        </p>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="rounded-xl bg-blue-950 p-5 text-white">
          <p className="text-sm font-medium text-blue-100">
            Overall SLA Compliance
          </p>
          <div className="mt-2 flex items-end justify-between">
            <h2 className="text-4xl font-extrabold">94.0%</h2>
            <span className="text-xs font-bold text-emerald-300">
              +3.2%
            </span>
          </div>
        </div>

        {slaItems.map((item) => (
          <div key={item.label}>
            <div className="mb-2 flex justify-between text-sm">
              <span className="font-bold text-slate-700">
                {item.label}
              </span>
              <span className="font-extrabold text-slate-950">
                {item.value}%
              </span>
            </div>

            <Progress
              value={item.value}
              className={`h-2.5 bg-slate-100 ${item.color}`}
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
