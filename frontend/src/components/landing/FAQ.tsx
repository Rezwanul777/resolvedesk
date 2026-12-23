
"use client";

import { useState } from "react";
import { ArrowRight, ChevronDown, TicketCheck } from "lucide-react";

const faqs = [
  {
    question: "What is ResolveDesk?",
    answer:
      "ResolveDesk is a customer support and helpdesk platform that helps businesses manage tickets, conversations, teams, and SLAs.",
  },
  {
    question: "How does ticket management work?",
    answer:
      "Customers submit support tickets through the portal. Agents can review, assign, prioritize, and respond to tickets from the shared inbox.",
  },
  {
    question: "What is SLA tracking?",
    answer:
      "SLA tracking helps teams monitor response and resolution deadlines. ResolveDesk highlights tickets approaching or exceeding their targets.",
  },
  {
    question: "Can multiple agents work together?",
    answer:
      "Yes. Teams can assign tickets, add private internal notes, mention colleagues, and collaborate on customer requests.",
  },
  {
    question: "Can I change my plan later?",
    answer:
      "Yes. You can choose a plan based on your team's requirements and contact the sales team for plan changes.",
  },
  {
    question: "Is customer data secure?",
    answer:
      "ResolveDesk is designed with workspace isolation and role-based access controls to help protect customer and business information.",
  },
];

export default function FAQ() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <section id="faq" className="bg-slate-50 px-5 py-10 sm:px-8 lg:px-16">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <span className="text-sm font-semibold uppercase tracking-widest text-blue-600">
            FAQ
          </span>

          <h2 className="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl">
            Frequently asked questions
          </h2>

          <p className="mt-5 max-w-md leading-7 text-slate-500">
            Find answers to common questions about tickets, teams, SLA, and
            pricing.
          </p>

          <div className="mt-8 flex items-center gap-3 rounded-xl border border-blue-100 bg-white p-5">
            <TicketCheck className="shrink-0 text-blue-600" size={25} />

            <div>
              <p className="font-semibold text-slate-900">
                Still have questions?
              </p>

              <a
                href="/contact"
                className="mt-1 inline-flex items-center gap-1 text-sm text-blue-600 hover:underline"
              >
                Contact our team <ArrowRight size={14} />
              </a>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, index) => {
            const isOpen = openFaq === index;

            return (
              <div
                key={faq.question}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : index)}
                  className="flex w-full items-center justify-between gap-4 p-5 text-left"
                  aria-expanded={isOpen}
                >
                  <span className="text-sm font-semibold text-slate-800">
                    {faq.question}
                  </span>

                  <ChevronDown
                    size={19}
                    className={`shrink-0 text-blue-600 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 text-sm leading-7 text-slate-500">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
