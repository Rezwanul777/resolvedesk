
import {
  Headset,
  Clock3,
  BarChart3,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";

const benefits = [
  {
    icon: Headset,
    title: "Centralized Customer Support",
    description:
      "Manage all customer conversations and support tickets from one organized workspace.",
  },
  {
    icon: Clock3,
    title: "Faster Response Time",
    description:
      "Reduce response delays with smart ticket assignment and SLA tracking.",
  },
  {
    icon: BarChart3,
    title: "Powerful Analytics",
    description:
      "Monitor team performance, ticket volume, and customer satisfaction.",
  },
  {
    icon: ShieldCheck,
    title: "Secure Workspace",
    description:
      "Protect business data with role-based access and isolated workspaces.",
  },
  {
    icon: Users,
    title: "Team Collaboration",
    description:
      "Help agents collaborate using internal notes, mentions, and shared inboxes.",
  },
  {
    icon: Zap,
    title: "Smart Automation",
    description:
      "Automate ticket routing, SLA reminders, and escalation workflows.",
  },
];

export default function Benefits() {
  return (
    <section id="benefits" className="bg-white px-5 py-10 sm:px-8 lg:px-16">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-semibold uppercase tracking-widest text-blue-600">
            Why ResolveDesk
          </span>

          <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Everything your support team needs to{" "}
            <span className="text-blue-600">work smarter.</span>
          </h2>

          <p className="mt-5 leading-7 text-slate-500">
            Simplify customer support, improve team productivity, and deliver
            better customer experiences.
          </p>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="group rounded-2xl border border-slate-200 bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-100/50"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white">
                  <Icon size={23} />
                </div>

                <h3 className="mt-6 text-lg font-semibold text-slate-900">
                  {item.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-500">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
