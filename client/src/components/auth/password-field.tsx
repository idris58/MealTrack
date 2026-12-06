import { Eye, EyeOff, Lock } from "lucide-react";
import type { ReactNode } from "react";

import { PasswordStrengthIndicator } from "@/components/password-strength-indicator";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { AuthInput, authFieldIconClass, authFieldInvalidClass } from "./auth-input";

export function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  invalid,
  describedBy,
  visible,
  onToggleVisibility,
  showStrength = false,
  labelAction,
  visibilityLabels,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete: "current-password" | "new-password";
  invalid: boolean;
  describedBy: string;
  visible: boolean;
  onToggleVisibility: () => void;
  showStrength?: boolean;
  labelAction?: ReactNode;
  visibilityLabels?: { show: string; hide: string };
}) {
  const { t } = useI18n();

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <Label htmlFor={id} className="text-[hsl(var(--landing-ink))]">
          {label}
        </Label>
        {labelAction}
      </div>
      <div className="relative">
        <Lock className={authFieldIconClass} aria-hidden="true" />
        <AuthInput
          id={id}
          type={visible ? "text" : "password"}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required
          minLength={6}
          autoComplete={autoComplete}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={cn("pl-10 pr-12", invalid && authFieldInvalidClass)}
        />
        <span className="absolute right-1 top-1/2 -translate-y-1/2">
          <button
            type="button"
            onClick={onToggleVisibility}
            aria-label={
              visible
                ? visibilityLabels?.hide ?? t("auth.hidePassword")
                : visibilityLabels?.show ?? t("auth.showPassword")
            }
            aria-pressed={visible}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-[hsl(var(--landing-muted))] transition-colors hover:text-[hsl(var(--landing-ink))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--landing-emerald))] focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(var(--landing-card))]"
          >
            {visible ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </span>
      </div>
      {showStrength ? <PasswordStrengthIndicator password={value} /> : null}
    </div>
  );
}
