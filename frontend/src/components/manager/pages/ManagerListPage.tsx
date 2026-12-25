
import type { ElementType } from "react";
import { Card, CardContent } from "@/components/ui/card";
import ManagerPageHeader from "../shared/ManagerPageHeader";
import ManagerStatCard from "../shared/ManagerStatCard";
import ManagerDataTable, { type ManagerRow } from "../shared/ManagerDataTable";

type Stat = {
  title: string;
  value: string;
  description: string;
  icon: ElementType;
};

type Props = {
  title: string;
  description: string;
  action?: React.ReactNode;
  stats: Stat[];
  rows: ManagerRow[];
  searchPlaceholder?: string;
};

export default function ManagerListPage({
  title,
  description,
  action,
  stats,
  rows,
  searchPlaceholder,
}: Props) {
  return (
    <div className="space-y-7">
      <ManagerPageHeader title={title} description={description}>
        {action}
      </ManagerPageHeader>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <ManagerStatCard key={stat.title} {...stat} />
        ))}
      </section>

      <Card className="rounded-2xl border-slate-200 shadow-sm">
        <CardContent className="p-0">
          <ManagerDataTable
            rows={rows}
            searchPlaceholder={searchPlaceholder}
          />
        </CardContent>
      </Card>
    </div>
  );
}
