"use client";
import { useEffect, useState } from "react";
import { api } from "../../dashboard/common";
export default function Invitation() {
  const [token, set] = useState(""),
    [error, fail] = useState("");
  useEffect(() => {
    const t = new URLSearchParams(location.search).get("token");
    if (t) {
      sessionStorage.setItem("invitation", t);
      history.replaceState(null, "", location.pathname);
    }
    set(sessionStorage.getItem("invitation") || "");
  }, []);
  return (
    <main className="mx-auto max-w-lg my-28 p-6">
      <h1 className="text-3xl font-bold">Join the workspace</h1>
      <p className="my-5">
        Sign in with your invited email address. You can also accept this
        invitation under Account after signing in.
      </p>
      <button
        className="rounded-lg bg-primary text-white p-3"
        disabled={!token}
        onClick={async () => {
          try {
            await api("/invitations/accept", "POST", { token });
            sessionStorage.removeItem("invitation");
            location.replace("/dashboard");
          } catch (e) {
            fail(e.message);
          }
        }}
      >
        Accept invitation
      </button>{" "}
      <a href="/sign-in">Sign in</a>
      <p>{error}</p>
    </main>
  );
}
