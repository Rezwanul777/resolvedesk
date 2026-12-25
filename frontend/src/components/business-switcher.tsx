"use client";

import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { Select } from "@/components/ui/select";
import { useMyWorkspaces } from "@/hooks/use-workspaces";

/**
 * For people who work in more than one business: pick which one you are in. The current business
 * is always visible while you are inside /b/<slug>. Switching clears cached tickets, so nothing
 * from the other business can show for a moment.
 */
export function BusinessSwitcher() {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const mine = useMyWorkspaces(true);

  const staffOf = (mine.data ?? []).filter((m) => m.roles.includes("AGENT") || m.roles.includes("MANAGER"));
  if (staffOf.length < 2) return null;

  const current = /^\/b\/([^/]+)/.exec(pathname)?.[1] ?? "";
  // Keep the same area (inbox, manager, ...) when it exists in the other business.
  const area = /^\/b\/[^/]+\/(agent|manager)(?:\/(members|teams|categories|deadlines|saved-replies|articles|settings))?/.exec(pathname);
  const suffix = area ? `/${area[1]}${area[1] === "manager" && area[2] ? `/${area[2]}` : ""}` : "";

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="business-switcher" className="sr-only">Business you are working in</label>
      <Select
        id="business-switcher"
        className="h-10 w-44 text-sm"
        value={staffOf.some((m) => m.workspace.slug === current) ? current : ""}
        onChange={(e) => {
          if (!e.target.value) return;
          // Forget cached ticket data from the business we are leaving.
          queryClient.removeQueries({ predicate: (q) => !["auth", "workspaces", "notifications"].includes(String(q.queryKey[0])) });
          router.push(`/b/${e.target.value}${suffix}`);
        }}
      >
        {!staffOf.some((m) => m.workspace.slug === current) && <option value="">Switch business</option>}
        {staffOf.map((m) => (
          <option key={m.workspace.id} value={m.workspace.slug}>{m.workspace.name}</option>
        ))}
      </Select>
    </div>
  );
}