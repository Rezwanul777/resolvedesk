
"use client";

import { useState } from "react";
import { UserPlus, Mail, Send, CheckCircle2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function InviteAgentDialog() {
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "AGENT",
    team: "Technical Support",
    message: "Welcome to our support team!",
  });

  function updateField(
    field: keyof typeof formData,
    value: string
  ) {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    setSubmitted(false);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    // TODO:
    // POST /api/v1/workspaces/:workspaceId/invitations
    // Send invitation through backend email service.
    // The backend must validate admin permission and workspace membership.

    setSubmitted(true);
  }

  function handleClose(value: boolean) {
    setOpen(value);

    if (!value) {
      setSubmitted(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogTrigger asChild>
        <Button className="bg-blue-950 font-bold text-white hover:bg-blue-900">
          <UserPlus className="mr-2 h-4 w-4" />
          Invite Agent
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-xl border-slate-200 bg-white sm:max-w-[500px]">
        <DialogHeader>
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-950">
            <UserPlus className="h-6 w-6" />
          </div>

          <DialogTitle className="text-xl font-extrabold text-slate-950">
            Invite Team Member
          </DialogTitle>

          <DialogDescription className="text-sm text-slate-500">
            Add a new support agent to your ResolveDesk workspace.
          </DialogDescription>
        </DialogHeader>

        {submitted ? (
          <div className="space-y-4 py-6 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />

            <h3 className="font-bold text-slate-950">
              Form validation successful
            </h3>

            <p className="text-sm leading-6 text-slate-600">
              This is a frontend demo. No invitation email has been sent.
              Connect the invitation API to complete this action.
            </p>

            <Button
              onClick={() => handleClose(false)}
              className="bg-blue-950 font-bold text-white hover:bg-blue-900"
            >
              Close
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 pt-3">
            <div className="space-y-2">
              <Label htmlFor="agent-name" className="font-bold text-slate-800">
                Full Name
              </Label>
              <Input
                id="agent-name"
                placeholder="Enter full name"
                value={formData.name}
                onChange={(e) => updateField("name", e.target.value)}
                required
                className="border-slate-300 text-slate-900"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="agent-email" className="font-bold text-slate-800">
                Email Address
              </Label>
              <Input
                id="agent-email"
                type="email"
                placeholder="agent@example.com"
                value={formData.email}
                onChange={(e) => updateField("email", e.target.value)}
                required
                className="border-slate-300 text-slate-900"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="agent-role" className="font-bold text-slate-800">
                  Role
                </Label>
                <select
                  id="agent-role"
                  value={formData.role}
                  onChange={(e) => updateField("role", e.target.value)}
                  className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 outline-none focus:ring-2 focus:ring-blue-900"
                >
                  <option value="AGENT">Support Agent</option>
                  <option value="MANAGER">Manager</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="agent-team" className="font-bold text-slate-800">
                  Team
                </Label>
                <select
                  id="agent-team"
                  value={formData.team}
                  onChange={(e) => updateField("team", e.target.value)}
                  className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 outline-none focus:ring-2 focus:ring-blue-900"
                >
                  <option>Technical Support</option>
                  <option>Billing Support</option>
                  <option>General Support</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="agent-message" className="font-bold text-slate-800">
                Invitation Message
              </Label>
              <Input
                id="agent-message"
                value={formData.message}
                onChange={(e) => updateField("message", e.target.value)}
                className="border-slate-300 text-slate-900"
              />
            </div>

            <DialogFooter className="gap-2 border-t border-slate-100 pt-4 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleClose(false)}
                className="border-slate-300 font-semibold text-slate-700"
              >
                Cancel
              </Button>

              <Button
                type="submit"
                className="bg-blue-950 font-bold text-white hover:bg-blue-900"
              >
                <Send className="mr-2 h-4 w-4" />
                Send Invitation
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
