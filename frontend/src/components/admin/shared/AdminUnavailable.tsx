import { Card, CardContent } from "@/components/ui/card";

export default function AdminUnavailable({ feature }: { feature: string }) {
  return (
    <Card>
      <CardContent className="p-5" role="status">
        <p className="font-semibold text-slate-900">{feature} is unavailable.</p>
        <p className="mt-1 text-sm text-slate-600">
          The current admin API does not provide this data or action.
        </p>
      </CardContent>
    </Card>
  );
}
