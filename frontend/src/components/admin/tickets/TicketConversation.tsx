
"use client";

import { useState } from "react";
import { Send, Paperclip, Lock, MessageCircle } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const messages = [
  {
    name: "Sarah Johnson",
    initials: "SJ",
    role: "Customer",
    time: "Today, 10:30 AM",
    message:
      "Hello, I am having an issue with my recent payment. The transaction was completed, but my order is still showing as unpaid.",
    internal: false,
  },
  {
    name: "Alex Morgan",
    initials: "AM",
    role: "Support Agent",
    time: "Today, 10:45 AM",
    message:
      "Thank you for contacting us. We are checking your payment transaction and will update you shortly.",
    internal: false,
  },
  {
    name: "Alex Morgan",
    initials: "AM",
    role: "Internal Note",
    time: "Today, 10:50 AM",
    message:
      "Check the payment gateway transaction ID before issuing any refund.",
    internal: true,
  },
];

export default function TicketConversation() {
  const [message, setMessage] = useState("");
  const [isInternal, setIsInternal] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!message.trim()) return;

    // TODO: Send message to backend API.
    // Keep the internal/public distinction enforced by the server.

    setMessage("");
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 p-5">
        <div>
          <h2 className="font-bold text-slate-950">Conversation</h2>
          <p className="mt-1 text-xs text-slate-500">
            Ticket communication history
          </p>
        </div>
        <MessageCircle className="h-5 w-5 text-blue-950" />
      </div>

      <div className="space-y-6 p-5">
        {messages.map((item, index) => (
          <div key={index} className="flex gap-3">
            <Avatar className="h-10 w-10 border border-slate-200">
              <AvatarFallback className="bg-blue-100 font-bold text-blue-950">
                {item.initials}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold text-slate-950">
                  {item.name}
                </p>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                  {item.role}
                </span>
                <span className="text-xs text-slate-400">{item.time}</span>
              </div>

              <div
                className={`mt-2 rounded-xl p-4 text-sm leading-6 ${
                  item.internal
                    ? "border border-amber-200 bg-amber-50 text-amber-950"
                    : "bg-slate-50 text-slate-700"
                }`}
              >
                {item.internal && (
                  <p className="mb-2 flex items-center gap-1 text-xs font-bold text-amber-800">
                    <Lock className="h-3 w-3" /> Private internal note
                  </p>
                )}
                {item.message}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-slate-200 p-5">
        <div className="mb-4 flex gap-2">
          <Button
            type="button"
            size="sm"
            variant={!isInternal ? "default" : "outline"}
            onClick={() => setIsInternal(false)}
            className={!isInternal ? "bg-blue-950 text-white" : ""}
          >
            <MessageCircle className="mr-2 h-4 w-4" />
            Reply
          </Button>

          <Button
            type="button"
            size="sm"
            variant={isInternal ? "default" : "outline"}
            onClick={() => setIsInternal(true)}
            className={isInternal ? "bg-amber-700 text-white hover:bg-amber-800" : ""}
          >
            <Lock className="mr-2 h-4 w-4" />
            Internal Note
          </Button>
        </div>

        <form onSubmit={handleSubmit}>
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={
              isInternal
                ? "Write a private internal note..."
                : "Write your reply to the customer..."
            }
            className="min-h-28 resize-y border-slate-300 text-slate-900 placeholder:text-slate-400"
          />

          <div className="mt-3 flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-slate-600"
            >
              <Paperclip className="mr-2 h-4 w-4" />
              Attach file
            </Button>

            <Button
              type="submit"
              disabled={!message.trim()}
              className={
                isInternal
                  ? "bg-amber-700 font-bold text-white hover:bg-amber-800"
                  : "bg-blue-950 font-bold text-white hover:bg-blue-900"
              }
            >
              <Send className="mr-2 h-4 w-4" />
              {isInternal ? "Add Note" : "Send Reply"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
