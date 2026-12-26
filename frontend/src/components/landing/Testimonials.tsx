
import { Star, MessageCircle } from "lucide-react";

const testimonials = [
  {
    name: "Sarah Johnson",
    role: "Customer Success Manager",
    company: "Cloudify",
    initials: "SJ",
    quote:
      "ResolveDesk helped our support team organize tickets and respond to customers more efficiently.",
  },
  {
    name: "Michael Chen",
    role: "Operations Manager",
    company: "TechNova",
    initials: "MC",
    quote:
      "The shared inbox and SLA tracking make it much easier to understand our team's daily workload.",
  },
  {
    name: "Emily Davis",
    role: "Founder",
    company: "GrowthLab",
    initials: "ED",
    quote:
      "A clean and simple support platform. Our team can collaborate without losing track of conversations.",
  },
];

export default function Testimonials() {
  return (
    <section
      id="testimonials"
      className="border-y border-slate-100 bg-slate-50 px-5 py-10 sm:px-8 lg:px-16"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          {/* <span className="text-sm font-semibold uppercase tracking-widest text-blue-600">
            Testimonials
          </span> */}

          <h2 className="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl">
            Loved by support teams
          </h2>

          <p className="mt-4 text-slate-500">
            See how organized support workflows can make a difference.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {testimonials.map((item) => (
            <article
              key={item.name}
              className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="flex gap-1 text-amber-400">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star key={index} size={17} fill="currentColor" />
                ))}
              </div>

              <MessageCircle className="mt-7 text-blue-600" size={25} />

              <p className="mt-4 min-h-24 text-sm leading-7 text-slate-600">
                "{item.quote}"
              </p>

              <div className="mt-7 flex items-center gap-3 border-t border-slate-100 pt-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                  {item.initials}
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {item.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {item.role} · {item.company}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Demo testimonials. Replace with verified customer reviews.
        </p>
      </div>
    </section>
  );
}
