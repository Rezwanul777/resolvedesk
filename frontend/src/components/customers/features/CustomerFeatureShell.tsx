
import type { ReactNode } from "react";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Headset } from "lucide-react";

import { useMyWorkspaces } from "@/hooks/use-workspaces";
import type { Workspace } from "@/types/workspace";

type CustomerFeatureShellProps = {
  title: string;
  description: string;
  children: ReactNode | ((workspace: Workspace) => ReactNode);
};

export default function CustomerFeatureShell({
  title,
  description,
  children,
}: CustomerFeatureShellProps) {
  const mine = useMyWorkspaces();
  const [selectedId, setSelectedId] = useState("");
  const workspaces =
    mine.data
      ?.filter((membership) => membership.roles.includes("CUSTOMER"))
      .map((membership) => membership.workspace) ?? [];
  const workspace = workspaces.find((item) => item.id === selectedId) ?? workspaces[0];

  return (
    <section className="min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/customer"
              className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-950"
            >
              <ArrowLeft size={16} />
              Back to Customer Portal
            </Link>

            <h1 className="text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">
              {title}
            </h1>
            <p className="mt-2 text-sm text-slate-600">{description}</p>
          </div>

          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-950 text-white">
            <Headset size={24} />
          </div>
        </div>

        {mine.isPending ? (
          <div className="h-40 animate-pulse rounded-2xl bg-white" aria-label="Loading your businesses" />
        ) : mine.isError ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            Could not load your businesses. {mine.error.message}
          </p>
        ) : workspaces.length === 0 ? (
          <p role="status" className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
            No customer business is connected to your account yet.
          </p>
        ) : (
          <>
            {workspaces.length > 1 && (
              <label className="flex flex-wrap items-center gap-3 text-sm font-medium text-slate-700">
                Business
                <select
                  className="h-10 min-w-56 rounded-md border border-slate-200 bg-white px-3"
                  value={workspace?.id ?? ""}
                  onChange={(event) => setSelectedId(event.target.value)}
                >
                  {workspaces.map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
              </label>
            )}
            {typeof children === "function" && workspace ? children(workspace) : children}
          </>
        )}
      </div>
    </section>
  );
}
