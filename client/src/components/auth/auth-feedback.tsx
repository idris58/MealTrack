import { AlertCircle, CheckCircle2 } from "lucide-react";

export function AuthFeedback({
  error,
  message,
  hint,
}: {
  error: string | null;
  message: string | null;
  hint: string;
}) {
  return (
    <div
      id="auth-feedback"
      aria-live="polite"
      aria-atomic="true"
      className="min-h-12 space-y-2"
    >
      {error ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-3 text-sm leading-6 text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}
      {!error && message ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-[hsl(var(--landing-emerald)/0.25)] bg-[hsl(var(--landing-emerald-soft))] px-3.5 py-3 text-sm leading-6 text-[hsl(var(--landing-emerald-ink))]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{message}</span>
        </div>
      ) : null}
      {!error && !message ? (
        <p className="text-xs leading-5 text-[hsl(var(--landing-muted))]">{hint}</p>
      ) : null}
    </div>
  );
}
