import { SiteHeader } from "@/components/site-header";

//Header plus a centred content area. Used by pages after sign-in.


export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-secondary">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-6 py-10">{children}</main>
    </div>
  );
}