import { Section } from "@/components/home/section";

const facts = [
  { value: "1", label: "owner for every ticket" },
  { value: "2", label: "deadlines on every ticket" },
  { value: "3", label: "roles: customer, agent, manager" },
  { value: "0", label: "limits on tickets, agents or customers" },
];

/** Section 2: four product facts (not customer numbers). A quick scan of what the product promises. */
export function StatsStrip() {
  return (
    <Section className="!py-8">
      <dl className="grid grid-cols-2 gap-4 rounded-3xl border bg-white p-6 shadow-sm lg:grid-cols-4">
        {facts.map((f) => (
          <div key={f.label} className="flex flex-col gap-1 text-center">
            <dt className="order-2 text-sm text-muted-foreground">{f.label}</dt>
            <dd className="order-1 bg-gradient-to-r from-teal-600 to-violet-600 bg-clip-text font-heading text-4xl font-bold text-transparent">{f.value}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}