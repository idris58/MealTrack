import {
  ArrowDown,
  ArrowRight,
  Bell,
  Link2,
  RefreshCw,
  ShieldCheck,
  UsersRound,
  Utensils,
  WifiOff,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { LandingEyebrow } from "./primitives";

function HeroPreview() {
  const { t } = useI18n();

  const week = [
    { day: "14", meals: "10" },
    { day: "15", meals: "11" },
    { day: "16", meals: "9.5" },
    { day: "17", meals: "12" },
    { day: "18", meals: "8" },
    { day: "19", meals: "11.5" },
    { day: "20", meals: "10" },
  ];

  return (
    <div className="relative mt-7 sm:mt-9">
      <div
        aria-hidden="true"
        className="absolute -right-12 top-8 h-64 w-64 rounded-full bg-[hsl(var(--landing-emerald)/0.12)] blur-3xl"
      />

      <div className="landing-surface relative rounded-[1.6rem] p-4 sm:p-5">
        <div className="flex items-start justify-between gap-4 border-b border-[hsl(var(--landing-line))] pb-4">
          <div className="min-w-0">
            <p className="truncate font-heading text-[15px] font-semibold tracking-tight text-[hsl(var(--landing-ink))]">
              {t("hero.sampleMess")}
            </p>
            <p className="mt-1 text-[11px] text-[hsl(var(--landing-muted))]">
              {t("hero.sampleCycle")} · {t("hero.cycleLabel")}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[hsl(var(--landing-emerald)/0.25)] bg-[hsl(var(--landing-emerald-soft))] px-2.5 py-1 text-[10px] font-semibold text-[hsl(var(--landing-emerald-ink))]">
            <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--landing-emerald))]" aria-hidden="true" />
            {t("hero.status")}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card-soft))] px-3 py-2.5">
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[hsl(var(--landing-muted))]">
              {t("hero.mealRate")}
            </p>
            <p className="mt-1 font-heading text-[1.45rem] font-semibold tabular-nums leading-none text-[hsl(var(--landing-emerald-ink))]">
              ৳63.00
            </p>
          </div>
          <div className="rounded-xl border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card-soft))] px-3 py-2.5">
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[hsl(var(--landing-muted))]">
              {t("hero.totalMeals")}
            </p>
            <p className="mt-1 font-heading text-[1.45rem] font-semibold tabular-nums leading-none text-[hsl(var(--landing-ink))]">
              300
            </p>
          </div>
          <div className="rounded-xl border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card-soft))] px-3 py-2.5">
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[hsl(var(--landing-muted))]">
              {t("hero.deposits")}
            </p>
            <p className="mt-1 font-heading text-[1.45rem] font-semibold tabular-nums leading-none text-[hsl(var(--landing-ink))]">
              ৳31,500
            </p>
          </div>
          <div className="rounded-xl border border-[hsl(var(--landing-amber)/0.28)] bg-[hsl(var(--landing-amber-soft))] px-3 py-2.5">
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[hsl(var(--landing-amber))]">
              {t("hero.fundShort")}
            </p>
            <p className="mt-1 font-heading text-[1.45rem] font-semibold tabular-nums leading-none text-[hsl(var(--landing-amber))]">
              ৳900
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card-soft))] p-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[hsl(var(--landing-muted))]">
              {t("hero.week")}
            </p>
            <p className="text-[10px] text-[hsl(var(--landing-muted))]">{t("hero.weekHint")}</p>
          </div>
          <div className="mt-2.5 grid grid-cols-7 gap-1.5">
            {week.map(({ day, meals }, index) => (
              <div
                key={day}
                className={cn(
                  "rounded-lg border px-1 py-1.5 text-center",
                  index === 2
                    ? "border-[hsl(var(--landing-emerald)/0.35)] bg-[hsl(var(--landing-emerald-soft))]"
                    : "border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card))]",
                )}
              >
                <p className="text-[9px] text-[hsl(var(--landing-muted))]">{day}</p>
                <p className="mt-0.5 font-heading text-[11px] font-semibold tabular-nums text-[hsl(var(--landing-ink))]">
                  {meals}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[hsl(var(--landing-line))] px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold text-[hsl(var(--landing-ink))]">{t("hero.member1")}</p>
              <p className="text-[9px] text-[hsl(var(--landing-muted))]">{t("hero.getsBack")}</p>
            </div>
            <span className="shrink-0 font-heading text-xs font-semibold tabular-nums text-[hsl(var(--landing-emerald-ink))]">
              +৳955
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[hsl(var(--landing-line))] px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold text-[hsl(var(--landing-ink))]">{t("hero.member2")}</p>
              <p className="text-[9px] text-[hsl(var(--landing-muted))]">{t("hero.paysIn")}</p>
            </div>
            <span className="shrink-0 font-heading text-xs font-semibold tabular-nums text-[hsl(var(--landing-amber))]">
              −৳415
            </span>
          </div>
        </div>

        <p className="mt-3 text-[9px] uppercase tracking-[0.14em] text-[hsl(var(--landing-muted))]">
          {t("hero.sampleNote")}
        </p>
      </div>

      <div
        aria-hidden="true"
        className="landing-surface absolute -right-2 -top-4 hidden items-center gap-2 rounded-full px-3 py-2 text-[10px] font-semibold text-[hsl(var(--landing-ink))] sm:flex"
      >
        <RefreshCw className="h-3.5 w-3.5 text-[hsl(var(--landing-emerald-ink))]" />
        {t("hero.chipUpdate")}
      </div>
      <div
        aria-hidden="true"
        className="landing-surface absolute -bottom-4 left-2 hidden items-center gap-2 rounded-full px-3 py-2 text-[10px] font-semibold text-[hsl(var(--landing-ink))] sm:flex"
      >
        <Utensils className="h-3.5 w-3.5 text-[hsl(var(--landing-amber))]" />
        {t("hero.chipHalf")}
      </div>
    </div>
  );
}

export function HeroSection({ withLang }: { withLang: (url: string) => string }) {
  const { t } = useI18n();

  return (
    <section aria-labelledby="hero-heading" className="relative">
      <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14 lg:px-8 lg:pb-24 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <LandingEyebrow>{t("hero.eyebrow")}</LandingEyebrow>
            <h1
              id="hero-heading"
              className="landing-h1 mt-5 text-balance font-heading text-[2.55rem] font-bold leading-[1.04] text-[hsl(var(--landing-ink))] sm:text-[3.15rem] lg:text-[3.55rem] xl:text-[3.95rem]"
            >
              {t("hero.titleA")}{" "}
              <span className="landing-emerald">{t("hero.titleB")}</span>
            </h1>
            <p className="landing-body mt-5 max-w-xl text-pretty text-[16px] leading-7 sm:text-[17px] sm:leading-8">
              {t("hero.lede")}
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button
                asChild
                size="lg"
                className="min-h-12 rounded-xl px-6 text-[15px] font-semibold shadow-[0_1px_0_hsl(0_0%_100%/0.35)_inset,0_14px_30px_-16px_hsl(var(--landing-emerald)/0.8)]"
              >
                <a href={withLang("/app/auth?mode=signup")} className="gap-2">
                  {t("hero.primary")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="min-h-12 rounded-xl border-[hsl(var(--landing-line-strong))] bg-[hsl(var(--landing-card)/0.6)] px-6 text-[15px] font-semibold text-[hsl(var(--landing-ink))]"
              >
                <a href="#how-it-works" className="gap-2">
                  {t("hero.secondary")}
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </a>
              </Button>
            </div>

            <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-5 text-[hsl(var(--landing-muted))]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[hsl(var(--landing-emerald-ink))]" aria-hidden="true" />
              {t("hero.trust")}
            </p>
          </div>

          <div className="lg:col-span-6">
            <HeroPreview />
          </div>
        </div>
      </div>
    </section>
  );
}

const capabilities = [
  { icon: WifiOff, title: "strip.offline", body: "strip.offlineBody" },
  { icon: Bell, title: "strip.push", body: "strip.pushBody" },
  { icon: Link2, title: "strip.share", body: "strip.shareBody" },
  { icon: UsersRound, title: "strip.roles", body: "strip.rolesBody" },
  { icon: Utensils, title: "strip.half", body: "strip.halfBody" },
] as const;

export function CapabilityStrip() {
  const { t } = useI18n();

  return (
    <section
      aria-label={t("strip.aria")}
      className="border-y border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-paper-deep)/0.72)]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="divide-y divide-[hsl(var(--landing-line))] sm:grid sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-5">
          {capabilities.map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex gap-3 px-0 py-4 last:border-b-0 sm:col-span-2 sm:px-5 sm:first:pl-0 sm:last:pr-0 lg:col-span-1 lg:px-5">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[hsl(var(--landing-emerald-soft))] text-[hsl(var(--landing-emerald-ink))]">
                <Icon className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[hsl(var(--landing-ink))]">{t(title)}</p>
                <p className="mt-0.5 text-[11px] leading-5 text-[hsl(var(--landing-muted))]">{t(body)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
