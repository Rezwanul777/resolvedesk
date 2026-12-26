
import { ArrowRight, Check } from "lucide-react";

const plans = [
  {
    name: "Starter",
    description: "For small teams getting started.",
    price: "$0",
    period: "forever",
    features: [
      "Up to 3 agents",
      "100 tickets per month",
      "Basic ticket management",
      "Customer portal",
      "Basic reports",
    ],
  },
  {
    name: "Professional",
    description: "For growing support teams.",
    price: "$29",
    period: "per agent / month",
    popular: true,
    features: [
      "Unlimited tickets",
      "Up to 15 agents",
      "SLA management",
      "Real-time conversations",
      "Automation & escalation",
      "Advanced analytics",
    ],
  },
  {
    name: "Enterprise",
    description: "For larger organizations.",
    price: "Custom",
    period: "contact sales",
    features: [
      "Unlimited agents",
      "Advanced workspace controls",
      "Custom SLA policies",
      "Priority support",
      "Advanced reporting",
      "Dedicated onboarding",
    ],
  },
];

export default function Pricing() {
  return (
    <section id="pricing" className="bg-white px-5 py-24 sm:px-8 lg:px-16">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-semibold uppercase tracking-widest text-blue-600">
            Pricing Plans
          </span>

          <h2 className="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl">
            Simple pricing that grows with you
          </h2>

          <p className="mt-4 text-slate-500">
            Choose the right plan for your customer support team.
          </p>
        </div>

        <div className="mt-14 grid items-stretch gap-6 lg:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative flex flex-col rounded-2xl border bg-white p-8 ${
                plan.popular
                  ? "border-blue-600 shadow-xl shadow-blue-100"
                  : "border-slate-200"
              }`}
            >
              {plan.popular && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-blue-600 px-4 py-1 text-xs font-semibold text-white">
                  Most Popular
                </span>
              )}

              <h3 className="text-xl font-bold text-slate-900">
                {plan.name}
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                {plan.description}
              </p>

              <div className="mt-7">
                <span className="text-4xl font-bold text-slate-900">
                  {plan.price}
                </span>
                <p className="mt-1 text-xs text-slate-500">{plan.period}</p>
              </div>

              <div className="my-7 h-px bg-slate-100" />

              <ul className="flex-1 space-y-4">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-center gap-3 text-sm text-slate-600"
                  >
                    <Check size={17} className="shrink-0 text-blue-600" />
                    {feature}
                  </li>
                ))}
              </ul>

              <a
                href={
                  plan.name === "Enterprise" ? "/contact" : "/register"
                }
                className={`mt-9 flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition ${
                  plan.popular
                    ? "bg-blue-600 text-white hover:bg-blue-700"
                    : "border border-slate-200 text-slate-800 hover:border-blue-600 hover:text-blue-600"
                }`}
              >
                {plan.name === "Enterprise" ? "Contact Sales" : "Get Started"}
                <ArrowRight size={16} />
              </a>
            </div>
          ))}
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Demo pricing. Confirm actual prices and plan limits before publishing.
        </p>
      </div>
    </section>
  );
}
