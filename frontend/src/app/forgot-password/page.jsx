"use client";
import { useState } from "react";
import { api } from "../dashboard/common";
import { Logo } from "@/components/logo";
export default function Reset() {
  const [step, next] = useState(0),
    [msg, say] = useState(""),
    [busy, lock] = useState(false);
  return (
    <main className="mx-auto max-w-lg w-full p-6 my-24">
      <Logo />
      <h1 className="mt-10 text-3xl font-bold">Reset password</h1>
      <p role="status" className="my-4">
        {msg}
      </p>
      {step < 2 && (
        <form
          className="grid gap-4 mb-6"
          onSubmit={async (e) => {
            e.preventDefault();
            lock(true);
            try {
              await api(
                step ? "/auth/reset-password" : "/auth/forgot-password",
                "POST",
                Object.fromEntries(new FormData(e.target)),
              );
              say(
                step
                  ? "Password updated. Sign in below."
                  : "Enter the code sent to your email.",
              );
              next(step + 1);
            } catch (e) {
              say(e.message);
            } finally {
              lock(false);
            }
          }}
        >
          <input
            className="p-3 border rounded"
            required
            type="email"
            placeholder="Email"
            name="email"
            readOnly={step === 1}
          />
          {step === 1 && (
            <>
              <input
                className="p-3 border rounded"
                name="otp"
                required
                placeholder="6-digit code"
                pattern="[0-9]{6}"
              />
              <input
                className="p-3 border rounded"
                type="password"
                name="newPassword"
                minLength={8}
                maxLength={20}
                required
                placeholder="New password"
              />
              <small>
                Use 8–20 characters including uppercase, lowercase, a number and
                a special character.
              </small>
            </>
          )}
          <button disabled={busy} className="bg-primary rounded p-3 text-white">
            {step ? "Reset password" : "Email my code"}
          </button>
        </form>
      )}
      <a className="text-primary" href="/sign-in">
        Back to sign in
      </a>
    </main>
  );
}
