
import {
      ArrowUpRight,
      Ticket,
      Clock3,
      CheckCircle2,
      Users,
      Plus,
      TrendingUp,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
      Card,
      CardContent,
      CardHeader,
      CardTitle,
} from "@/components/ui/card";

const stats = [
      {
            title: "Total Tickets",
            value: "1,284",
            change: "+12.5%",
            icon: Ticket,
      },
      {
            title: "Open Tickets",
            value: "248",
            change: "+5.2%",
            icon: Clock3,
      },
      {
            title: "Resolved Tickets",
            value: "892",
            change: "+18.2%",
            icon: CheckCircle2,
      },
      {
            title: "Active Agents",
            value: "24",
            change: "+2 new",
            icon: Users,
      },
];

export default function DashboardPage() {
      return (
            <div className="space-y-8">
                  {/* Page Header */}
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                              <p className="mb-2 text-sm text-slate-500">
                                    Wednesday, December 23, 2026
                              </p>
                              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                                    Dashboard Overview
                              </h1>
                              <p className="mt-2 text-sm text-slate-400">
                                    Welcome back! Here&apos;s what&apos;s happening in your workspace.
                              </p>
                        </div>

                        <Button className="bg-blue-600 text-white hover:bg-blue-700">
                              <Plus className="mr-2 h-4 w-4" />
                              Create Ticket
                        </Button>
                  </div>

                  {/* Statistics */}
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        {stats.map((stat) => {
                              const Icon = stat.icon;

                              return (
                                    <Card
                                          key={stat.title}
                                          className="border-slate-800 bg-[#111827] text-white shadow-none"
                                    >
                                          <CardContent className="p-5">
                                                <div className="flex items-center justify-between">
                                                      <p className="text-sm text-slate-400">
                                                            {stat.title}
                                                      </p>

                                                      <div className="rounded-lg bg-blue-500/10 p-2.5">
                                                            <Icon className="h-5 w-5 text-blue-400" />
                                                      </div>
                                                </div>

                                                <div className="mt-5 flex items-end justify-between">
                                                      <h2 className="text-3xl font-bold tracking-tight">
                                                            {stat.value}
                                                      </h2>

                                                      <span className="flex items-center gap-1 text-xs font-medium text-emerald-400">
                                                            <TrendingUp className="h-3.5 w-3.5" />
                                                            {stat.change}
                                                      </span>
                                                </div>

                                                <p className="mt-2 text-xs text-slate-500">
                                                      Compared to last month
                                                </p>
                                          </CardContent>
                                    </Card>
                              );
                        })}
                  </div>

                  {/* Main Dashboard Sections */}
                  <div className="grid gap-6 xl:grid-cols-3">
                        {/* Activity */}
                        <Card className="border-slate-800 bg-[#111827] text-white shadow-none xl:col-span-2">
                              <CardHeader className="flex flex-row items-center justify-between">
                                    <div>
                                          <CardTitle className="text-base">
                                                Ticket Activity
                                          </CardTitle>
                                          <p className="mt-1 text-xs text-slate-500">
                                                Overview of your support activity
                                          </p>
                                    </div>

                                    <Button
                                          variant="outline"
                                          size="sm"
                                          className="border-slate-700 bg-transparent text-slate-300 hover:bg-slate-800"
                                    >
                                          This Week
                                          <ArrowUpRight className="ml-2 h-4 w-4" />
                                    </Button>
                              </CardHeader>

                              <CardContent>
                                    <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-900/40">
                                          <TrendingUp className="mb-3 h-10 w-10 text-blue-400" />
                                          <p className="text-sm font-medium text-slate-300">
                                                Ticket activity chart
                                          </p>
                                          <p className="mt-1 text-xs text-slate-500">
                                                Recharts integration will go here.
                                          </p>
                                    </div>
                              </CardContent>
                        </Card>

                        {/* SLA Performance */}
                        <Card className="border-slate-800 bg-[#111827] text-white shadow-none">
                              <CardHeader>
                                    <CardTitle className="text-base">
                                          SLA Performance
                                    </CardTitle>
                                    <p className="text-xs text-slate-500">
                                          Current service level performance
                                    </p>
                              </CardHeader>

                              <CardContent className="space-y-6">
                                    <div>
                                          <div className="mb-2 flex justify-between text-sm">
                                                <span className="text-slate-400">Within SLA</span>
                                                <span className="font-semibold text-emerald-400">94%</span>
                                          </div>

                                          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                                                <div className="h-full w-[94%] rounded-full bg-emerald-500" />
                                          </div>
                                    </div>

                                    <div>
                                          <div className="mb-2 flex justify-between text-sm">
                                                <span className="text-slate-400">At Risk</span>
                                                <span className="font-semibold text-amber-400">4%</span>
                                          </div>

                                          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                                                <div className="h-full w-[4%] rounded-full bg-amber-500" />
                                          </div>
                                    </div>

                                    <div>
                                          <div className="mb-2 flex justify-between text-sm">
                                                <span className="text-slate-400">Breached</span>
                                                <span className="font-semibold text-red-400">2%</span>
                                          </div>

                                          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                                                <div className="h-full w-[2%] rounded-full bg-red-500" />
                                          </div>
                                    </div>

                                    <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-3">
                                          <p className="text-xs text-slate-400">
                                                Overall SLA compliance
                                          </p>
                                          <p className="mt-1 text-2xl font-bold text-blue-400">
                                                94.0%
                                          </p>
                                    </div>
                              </CardContent>
                        </Card>
                  </div>
            </div>
      );
}
