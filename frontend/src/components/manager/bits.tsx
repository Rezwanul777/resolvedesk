import { CircleCheck, TriangleAlert } from "lucide-react";

/** A red message for a failed save. Shows what the server said. */
export function ErrorBanner({ title, message }: { title: string; message: string }) {
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-destructive">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>
        <strong>{title}</strong> {message}
      </span>
    </div>
  );
}

/** A green message after a successful save. */
export function SuccessBanner({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="flex items-start gap-2.5 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-900">
      <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

export function FieldError({ message }: { message?: string }) {
  return message ? <p className="text-sm text-destructive">{message}</p> : null;
}

export function Skeleton({ className = "h-40" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-background ${className}`} aria-label="Loading" />;
}