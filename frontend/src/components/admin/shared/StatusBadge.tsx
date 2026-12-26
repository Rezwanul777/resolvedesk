
import { Badge } from "@/components/ui/badge";

const styles: Record<string, string> = {
  Open: "border-blue-200 bg-blue-100 text-blue-900",
  "In Progress": "border-indigo-200 bg-indigo-100 text-indigo-900",
  Pending: "border-amber-200 bg-amber-100 text-amber-900",
  Resolved: "border-emerald-200 bg-emerald-100 text-emerald-900",
  Closed: "border-slate-300 bg-slate-100 text-slate-800",
  Active: "border-emerald-200 bg-emerald-100 text-emerald-900",
  Inactive: "border-slate-300 bg-slate-100 text-slate-700",
  Blocked: "border-rose-200 bg-rose-100 text-rose-900",
  Deleted: "border-slate-300 bg-slate-100 text-slate-700",
  "At Risk": "border-amber-200 bg-amber-100 text-amber-900",
};

export default function StatusBadge({
  status,
}: {
  status: string;
}) {
  return (
    <Badge
      variant="neutral"
      className={`rounded-md px-2.5 py-1 font-bold ${styles[status] ?? "border-slate-300 bg-slate-100 text-slate-800"}`}
    >
      {status}
    </Badge>
  );
}
