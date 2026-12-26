"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useGoogleSignIn } from "@/hooks/use-auth";
import { USE_MOCK_AUTH } from "@/lib/auth-api";

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.81z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3a7.2 7.2 0 0 1-10.7-3.78H1.34v3.09A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.36 14.31a7.2 7.2 0 0 1 0-4.62V6.6H1.34a12 12 0 0 0 0 10.8l4.02-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.43-3.43A11.96 11.96 0 0 0 12 0 12 12 0 0 0 1.34 6.6l4.02 3.09A7.16 7.16 0 0 1 12 4.75z"
      />
    </svg>
  );
}

// Minimal types for the Google Identity Services script (https://accounts.google.com/gsi/client).
type GoogleCredentialResponse = { credential?: string };
type GoogleId = {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  renderButton: (element: HTMLElement, options: Record<string, string | number>) => void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const GSI_SRC = "https://accounts.google.com/gsi/client";

/** Loads the Google script once and draws the official Google button. */
function GoogleButton({ onToken }: { onToken: (idToken: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const onTokenRef = useRef(onToken);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    onTokenRef.current = onToken;
  });

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    function draw() {
      const id = window.google?.accounts.id;
      if (!id || !box.current) return;
      id.initialize({
        client_id: GOOGLE_CLIENT_ID!,
        callback: (response) => {
          if (response.credential) onTokenRef.current(response.credential);
        },
      });
      id.renderButton(box.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        width: box.current.offsetWidth || 320,
      });
    }

    if (window.google) {
      draw();
      return;
    }
    let script = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = GSI_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", draw);
    const onError = () => setFailed(true);
    script.addEventListener("error", onError);
    return () => {
      script?.removeEventListener("load", draw);
      script?.removeEventListener("error", onError);
    };
  }, []);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <p className="rounded-md border border-dashed border-input p-3 text-sm text-muted-foreground">
        Google sign-in is not set up. Add <code>NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> to{" "}
        <code>.env.local</code>.
      </p>
    );
  }
  if (failed) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Could not load Google sign-in. Check your connection and refresh.
      </p>
    );
  }
  return <div ref={box} className="flex min-h-11 justify-center" />;
}

/** The "or" divider and the Continue with Google button. Used on sign-in and sign-up. */
export function GoogleAuthSection() {
  const google = useGoogleSignIn();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 text-[13px] text-muted-foreground" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>

      {google.isError && (
        <p role="alert" className="text-sm text-destructive">
          Google sign-in did not work. {google.error.message}
        </p>
      )}

      {USE_MOCK_AUTH ? (
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => google.mutate(undefined)}
          disabled={google.isPending}
        >
          {google.isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <GoogleLogo />
          )}
          {google.isPending ? "Connecting to Google…" : "Continue with Google (demo)"}
        </Button>
      ) : (
        <GoogleButton onToken={(idToken) => google.mutate(idToken)} />
      )}
    </div>
  );
}
