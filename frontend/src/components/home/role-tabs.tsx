"use client";

import { useState } from "react";
import { Check } from "lucide-react";

import { Section, SectionHeading } from "./section";
import { cn } from "@/lib/utils";

const roles = [
  {
    key: "customer",
    label: "Customers",
    title: "Check progress yourself",
    text: "No more asking twice. Every request has a reference you can follow.",
    points: ["Open a request in a minute, with files", "Follow it under My tickets and reply in the same conversation", "Rate the solution, or say it is not solved", "Find answers in the help centre first"],
  },
  {
    key: "agent",
    label: "Agents",
    title: "See who has the case",
    text: "One inbox, clear owners and the time left on every ticket.",
    points: ["Status, priority and next deadline in one list", "Saved replies with blanks to fill in", "Internal notes the customer never sees", "Ask the AI for a priority suggestion"],
  },
  {
    key: "manager",
    label: "Managers",
    title: "Step in before it is late",
    text: "Your team, your rules, and a dashboard that shows where things stand.",
    points: ["Warnings before every deadline", "Assign or transfer a ticket", "Confirm or reject priority changes", "Set teams, categories, working hours and deadlines"],
  },
];

/** Section 6: one tab per role. Pick a role to see what it gets. */
export function RoleTabs() {
  const [active, setActive] = useState("customer");
  const role = roles.find((r) => r.key === active) ?? roles[0];

  return (
    <Section id="roles">
      <SectionHeading eyebrow="For everyone" title="One case, three people kept in the loop" center />
      <div role="tablist" aria-label="Choose a role" className="mx-auto mb-8 flex w-fit gap-1 rounded-full bg-secondary p-1.5">
        {roles.map((r) => (
          <button
            key={r.key}
            id={`tab-${r.key}`}
            role="tab"
            type="button"
            aria-selected={active === r.key}
            aria-controls={`panel-${r.key}`}
            onClick={() => setActive(r.key)}
            className={cn("h-11 cursor-pointer rounded-full px-5 text-[15px] font-semibold transition", active === r.key ? "bg-primary text-primary-foreground shadow" : "text-slate-700 hover:bg-white")}
          >
            {r.label}
          </button>
        ))}
      </div>
      <div id={`panel-${role.key}`} role="tabpanel" aria-labelledby={`tab-${role.key}`} className="mx-auto grid max-w-4xl gap-8 rounded-3xl border bg-gradient-to-br from-white to-teal-50 p-8 shadow-sm md:grid-cols-2">
        <div className="flex flex-col gap-3">
          <h3 className="text-2xl font-bold">{role.title}</h3>
          <p className="text-[16px] leading-relaxed text-slate-700">{role.text}</p>
        </div>
        <ul className="flex flex-col gap-3">
          {role.points.map((p) => (
            <li key={p} className="flex gap-3 text-[15.5px]">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-teal-600 text-white"><Check className="size-3.5" aria-hidden="true" /></span>
              {p}
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}