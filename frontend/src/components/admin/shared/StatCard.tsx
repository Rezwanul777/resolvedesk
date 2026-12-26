
import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface StatCardProps {
  title: string;
  value: string;
  change?: string;
  description?: string;
  icon: LucideIcon;
  positive?: boolean;
}

export default function StatCard({
  title,
  value,
  change,
  description,
  icon: Icon,
  positive = true,
}: StatCardProps) {
  return (
    <Card className="rounded-xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-600">
              {title}
            </p>
            <h3 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950">
              {value}
            </h3>
          </div>

          <div className="rounded-xl bg-blue-100 p-3 text-blue-900">
            <Icon className="h-5 w-5" />
          </div>
        </div>

        {(change || description) && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {change && (
              <span className={`text-xs font-bold ${positive ? "text-emerald-700" : "text-rose-700"}`}>
                {change}
              </span>
            )}
            {description && <span className="text-xs font-medium text-slate-500">{description}</span>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
