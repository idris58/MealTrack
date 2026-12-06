import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChefHat, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { useI18n, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Reveal hook — content is always visible; motion is additive only.   */
/* ------------------------------------------------------------------ */

export function useReveal() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          el.setAttribute("data-reveal", "in");
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return ref;
}

/* ------------------------------------------------------------------ */
/* Brand + typography                                                  */
/* ------------------------------------------------------------------ */

export function BrandLockup({
  compact = false,
  hideWordmarkOnTiny = false,
  href = "#top",
}: {
  compact?: boolean;
  hideWordmarkOnTiny?: boolean;
  /** Override the destination when the lockup appears outside the landing page. */
  href?: string;
}) {
  const { t } = useI18n();

  return (
    <a
      href={href}
      aria-label={t("nav.homeAria")}
      className="group inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg"
    >
      <span
        className={cn(
          "flex items-center justify-center rounded-[0.7rem] bg-[hsl(var(--landing-deep))] text-[hsl(var(--landing-emerald))] shadow-sm ring-1 ring-[hsl(var(--landing-emerald)/0.25)] transition-transform duration-200 group-hover:-rotate-3",
          compact ? "h-8 w-8" : "h-9 w-9",
        )}
      >
        <ChefHat className={compact ? "h-4 w-4" : "h-[18px] w-[18px]"} strokeWidth={2.1} aria-hidden="true" />
      </span>
      <span
        className={cn(
          "font-heading font-semibold tracking-[-0.03em] text-[hsl(var(--landing-ink))]",
          compact ? "text-[15px]" : "text-[17px]",
          hideWordmarkOnTiny && "hidden min-[380px]:inline",
        )}
      >
        MealTrack
      </span>
    </a>
  );
}

export function LandingEyebrow({
  children,
  amber = false,
  className,
}: {
  children: ReactNode;
  amber?: boolean;
  className?: string;
}) {
  return (
    <p className={cn("landing-eyebrow", amber && "landing-eyebrow-amber", className)}>
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  body,
  align = "left",
  amber = false,
  className,
}: {
  eyebrow: string;
  title: string;
  body?: string;
  align?: "left" | "center";
  amber?: boolean;
  className?: string;
}) {
  return (
    <div className={cn(align === "center" && "mx-auto text-center", className)}>
      <LandingEyebrow amber={amber}>{eyebrow}</LandingEyebrow>
      <h2 className="landing-heading landing-ink mt-4 text-balance font-heading text-[1.9rem] font-semibold leading-[1.12] sm:text-[2.35rem] lg:text-[2.75rem]">
        {title}
      </h2>
      {body ? (
        <p
          className={cn(
            "landing-body mt-4 max-w-2xl text-[15px] leading-7 sm:text-base",
            align === "center" && "mx-auto",
          )}
        >
          {body}
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Theme switch — identical markup for static and hydrated pages       */
/* ------------------------------------------------------------------ */

function ThemeSwitchButton({
  dark,
  label,
  onClick,
  staticMode = false,
}: {
  dark: boolean;
  label: string;
  onClick?: () => void;
  staticMode?: boolean;
}) {
  const { t } = useI18n();

  return (
    <button
      type="button"
      data-seo-theme={staticMode ? "" : undefined}
      data-seo-theme-label-dark={staticMode ? t("nav.switchDark") : undefined}
      data-seo-theme-label-light={staticMode ? t("nav.switchLight") : undefined}
      aria-label={label}
      aria-pressed={dark}
      onClick={onClick}
      className="relative inline-flex h-11 w-14 shrink-0 items-center justify-center rounded-full border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card-soft))] p-0 shadow-sm transition-colors hover:border-[hsl(var(--landing-line-strong))] hover:bg-[hsl(var(--landing-card))]"
    >
      <span
        data-seo-theme-knob={staticMode ? "" : undefined}
        className={cn(
          "absolute left-1 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[hsl(var(--landing-paper))] shadow-sm ring-1 ring-[hsl(var(--landing-line))] transition-transform duration-300",
          dark ? "translate-x-[1.25rem]" : "translate-x-0",
        )}
      >
        <Sun
          data-seo-theme-sun={staticMode ? "" : undefined}
          className={cn(
            "absolute h-4 w-4 text-[hsl(var(--landing-amber))] transition-all duration-300",
            dark ? "rotate-90 scale-75 opacity-0" : "rotate-0 scale-100 opacity-100",
          )}
          aria-hidden="true"
        />
        <Moon
          data-seo-theme-moon={staticMode ? "" : undefined}
          className={cn(
            "absolute h-4 w-4 text-[hsl(var(--landing-emerald-ink))] transition-all duration-300",
            dark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-75 opacity-0",
          )}
          aria-hidden="true"
        />
      </span>
      <span className="sr-only">{t("nav.theme")}</span>
    </button>
  );
}

export function StaticThemeToggle() {
  const { t } = useI18n();
  return <ThemeSwitchButton dark={false} label={t("nav.switchDark")} staticMode />;
}

export function InteractiveThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const { t } = useI18n();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const dark = mounted && resolvedTheme === "dark";

  return (
    <ThemeSwitchButton
      dark={dark}
      label={dark ? t("nav.switchLight") : t("nav.switchDark")}
      onClick={() => setTheme(dark ? "light" : "dark")}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Locale switch — anchors when static (crawlable), buttons when live  */
/* ------------------------------------------------------------------ */

const localeOptions: Array<{ value: Locale; label: string; full: string; href: string }> = [
  { value: "en", label: "EN", full: "English", href: "/" },
  { value: "bn", label: "বাং", full: "বাংলা", href: "/bn" },
];

const localeGroupClass =
  "inline-flex h-12 shrink-0 items-center rounded-full border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card-soft))] p-0.5 shadow-sm";

const localeOptionClass =
  "inline-flex h-11 min-w-11 items-center justify-center rounded-full px-2.5 text-[11px] font-bold leading-none transition-colors";

export function StaticLocaleSwitch({ locale }: { locale: Locale }) {
  const { t } = useI18n();

  return (
    <div className={localeGroupClass} role="group" aria-label={t("nav.switchLang")}>
      {localeOptions.map(({ value, label, full, href }) => {
        const active = locale === value;
        return (
          <a
            key={value}
            href={href}
            hrefLang={value}
            lang={value}
            aria-label={full}
            aria-current={active ? "page" : undefined}
            className={cn(
              localeOptionClass,
              active
                ? "bg-[hsl(var(--landing-card))] text-[hsl(var(--landing-ink))] shadow-sm ring-1 ring-[hsl(var(--landing-line))]"
                : "text-[hsl(var(--landing-muted))] hover:text-[hsl(var(--landing-ink))]",
            )}
          >
            {label}
          </a>
        );
      })}
    </div>
  );
}

export function InteractiveLocaleSwitch() {
  const { locale, setLocale, t } = useI18n();

  return (
    <div className={localeGroupClass} role="group" aria-label={t("nav.switchLang")}>
      {localeOptions.map(({ value, label, full }) => {
        const active = locale === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => setLocale(value)}
            aria-label={full}
            aria-pressed={active}
            className={cn(
              localeOptionClass,
              active
                ? "bg-[hsl(var(--landing-card))] text-[hsl(var(--landing-ink))] shadow-sm ring-1 ring-[hsl(var(--landing-line))]"
                : "text-[hsl(var(--landing-muted))] hover:text-[hsl(var(--landing-ink))]",
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
