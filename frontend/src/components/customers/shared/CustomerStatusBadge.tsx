
import { Badge } from "@/components/ui/badge";

export default function CustomerStatusBadge({
  status,
}: {
  status: string;
}) {
  const styles: Record<string, string> = {
    OPEN: "border-blue-200 bg-blue-50 text-blue-700",
    "IN PROGRESS": "border-violet-200 bg-violet-50 text-violet-700",
    "WAITING FOR CUSTOMER": "border-amber-200 bg-amber-50 text-amber-700",
    RESOLVED: "border-emerald-200 bg-emerald-50 text-emerald-700",
    CLOSED: "border-slate-200 bg-slate-100 text-slate-600",
  };

  return (
    <Badge
      variant="neutral"
      className={styles[status.replace(/_/g, " ").toUpperCase()] ?? "border-slate-200 bg-slate-50 text-slate-600"}
    >
      {status.replace(/_/g, " ")}
    </Badge>
  );
}
