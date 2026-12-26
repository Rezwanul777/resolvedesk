
import { Suspense } from "react";

import type { ReactNode } from "react";
import DashboardSidebar from "./DashboardSidebar";
import DashboardTopbar from "./DashboardTopbar";

type Props = {
  role: "manager" | "customer";
  children: ReactNode;
};

export default function DashboardShell({ role, children }: Props) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" aria-busy="true" />}>
      <div className="min-h-screen bg-slate-50">
        <div className="fixed inset-y-0 left-0 z-40 hidden w-[270px] lg:block">
          <DashboardSidebar role={role} />
        </div>

        <div className="min-h-screen lg:pl-[270px]">
          <DashboardTopbar role={role} />

          <main className="mx-auto w-full max-w-[1600px] p-4 md:p-6 xl:p-8">
            {children}
          </main>
        </div>
      </div>
    </Suspense>
  );
}
