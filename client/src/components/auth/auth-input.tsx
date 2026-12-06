import * as React from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const authFieldIconClass =
  "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(var(--landing-muted))]";

export const authFieldInvalidClass =
  "border-red-500/70 focus-visible:border-red-500 focus-visible:ring-red-500";

const authInputClass =
  "h-11 min-h-11 rounded-xl border-[hsl(var(--landing-line-strong))] bg-[hsl(var(--landing-card-soft))] text-[hsl(var(--landing-ink))] shadow-sm placeholder:text-[hsl(var(--landing-muted))] focus-visible:border-[hsl(var(--landing-emerald))] focus-visible:ring-2 focus-visible:ring-[hsl(var(--landing-emerald))] focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(var(--landing-card))]";

export const AuthInput = React.forwardRef<
  HTMLInputElement,
  React.ComponentProps<"input">
>(({ className, ...props }, ref) => (
  <Input ref={ref} className={cn(authInputClass, className)} {...props} />
));
AuthInput.displayName = "AuthInput";
