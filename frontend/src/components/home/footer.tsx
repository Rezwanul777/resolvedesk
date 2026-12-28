import Link from "next/link";

import { Logo } from "@/components/logo";

const cols = [
  { title: "Product", links: [["Features", "/#features"], ["How it works", "/#how"], ["AI priority", "/#ai"], ["Pricing", "/#pricing"]] },
  { title: "Account", links: [["Sign in", "/sign-in"], ["Create an account", "/sign-up"], ["Forgot password", "/forgot-password"]] },
  { title: "Learn", links: [["FAQ", "/#faq"], ["Privacy and safety", "/#security"]] },
];

export function HomeFooter() {
  return (
    <footer className="border-t bg-white px-6 py-12 lg:px-12">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="flex flex-col gap-3">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">Every request gets an owner and a deadline.</p>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title} className="flex flex-col gap-2.5 text-sm">
            <h2 className="mb-1 font-sans text-sm font-bold">{c.title}</h2>
            {c.links.map(([label, href]) => (
              <Link key={label} href={href} className="text-slate-600 hover:text-foreground hover:underline">{label}</Link>
            ))}
          </nav>
        ))}
      </div>
      <div className="mx-auto mt-10 max-w-6xl border-t pt-6 text-sm text-muted-foreground">Copyright By TeamDev-Force · </div>
    </footer>
  );
}