
import Link from "next/link";
import { createElement, type ElementType, type ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export type ManagerRow = {
  id: string;
  name: string;
  detail: string;
  status: string;
  href?: string;
};

type Stat = {
  title: string;
  value: string;
  description: string;
  icon: ElementType;
};

type Props = {
  title: string;
  description: string;
  action?: ReactNode;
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
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">{title}</h1>
          <p className="mt-1 text-sm text-slate-600">{description}</p>
        </div>
        {action}
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardContent className="flex items-center gap-3 p-5">
              {createElement(stat.icon, { className: "size-5 text-blue-950" })}
              <div>
                <p className="text-sm text-slate-500">{stat.title}</p>
                <p className="text-xl font-bold">{stat.value}</p>
                <p className="text-xs text-slate-500">{stat.description}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      <Card className="rounded-2xl border-slate-200 shadow-sm">
        <CardHeader><CardTitle>{searchPlaceholder ?? title}</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <tbody className="divide-y">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3">
                    {row.href ? <Link className="font-semibold text-primary hover:underline" href={row.href}>{row.name}</Link> : row.name}
                    <p className="mt-1 text-xs text-slate-500">{row.detail}</p>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600">{row.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
