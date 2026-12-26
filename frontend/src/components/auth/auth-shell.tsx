import { SiteHeader } from "@/components/site-header";

type AuthShellProps = {
  title: string;
  description: string;
  children: React.ReactNode;
};

/** Two-column layout shared by the sign-in and sign-up pages. */
export function AuthShell({ title, description, children }: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-secondary">
      <SiteHeader />
      <div className="flex flex-1 flex-col lg:flex-row">
        <main className="flex flex-1 items-center justify-center px-6 py-12">
          <div className="flex w-full max-w-[420px] flex-col gap-6">
            <div>
              <h1 className="text-[30px] font-bold leading-tight">{title}</h1>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{description}</p>
            </div>
            {children}
          </div>
        </main>

        <aside className="hidden flex-1 flex-col justify-center gap-5 bg-navy p-12 lg:flex">
          <h2 className="max-w-md text-4xl font-bold leading-tight text-white">
            Every request gets an owner and a deadline.
          </h2>
          <p className="max-w-md text-base leading-relaxed text-slate-300">
            Your account works for this business only. Other businesses on ResolveDesk cannot see
            your requests.
          </p>
          <div className="max-w-sm rounded-xl border border-slate-700 bg-slate-800/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="font-heading text-white">RD-1042</strong>
              <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
                In Progress
              </span>
            </div>
            <p className="mt-2 text-sm leading-snug text-slate-300">
              Order 5821 says delivered but not received
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
