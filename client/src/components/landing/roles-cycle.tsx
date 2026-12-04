import {
  ArrowRight,
  Check,
  Download,
  Link2,
  LockKeyhole,
  Scale,
  UsersRound,
  WifiOff,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { SectionHeading, useReveal } from "./primitives";

function CheckRow({ children, dark = false }: { children: string; dark?: boolean }) {
  return (
    <li className="flex items-start gap-2.5">
      <Check
        className={cn("mt-0.5 h-4 w-4 shrink-0", dark ? "text-[hsl(var(--landing-emerald))]" : "text-[hsl(var(--landing-emerald-ink))]")}
        aria-hidden="true"
      />
      <span className={cn("text-[13px] leading-6", dark ? "text-[hsl(var(--landing-on-deep-muted))]" : "text-[hsl(var(--landing-slate))]")}>
        {children}
      </span>
    </li>
  );
}

export function RolesSection({ withLang }: { withLang: (url: string) => string }) {
  const { t } = useI18n();
  const revealRef = useReveal();

  return (
    <section id="roles" aria-labelledby="roles-heading" className="scroll-mt-32 py-12 sm:py-20 lg:scroll-mt-24 lg:py-24">
      <div ref={revealRef} className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={t("roles.kicker")}
          title={t("roles.title")}
          body={t("roles.body")}
          align="center"
          className="max-w-2xl"
        />

        <div className="mt-10 grid gap-4 sm:gap-5 lg:grid-cols-2">
          {/* Manager — deep evergreen control panel */}
          <article className="landing-dark flex flex-col overflow-hidden rounded-[1.8rem] p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[hsl(var(--landing-emerald-on-deep))]">
                  {t("roles.managerEyebrow")}
                </p>
                <h3 className="landing-heading mt-3 text-balance font-heading text-[1.65rem] font-semibold leading-[1.15] text-[hsl(var(--landing-on-deep))] sm:text-[1.9rem]">
                  {t("roles.managerTitle")}
                </h3>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-[hsl(var(--landing-emerald))]">
                <Scale className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>

            <p className="mt-3 max-w-lg text-[13px] leading-6 text-[hsl(var(--landing-on-deep-muted))]">
              {t("roles.managerBody")}
            </p>

            <ul className="mt-6 space-y-3">
              {["roles.m1", "roles.m2", "roles.m3", "roles.m4"].map((key) => (
                <CheckRow key={key} dark>{t(key)}</CheckRow>
              ))}
            </ul>

            <div className="mt-7 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[hsl(var(--landing-on-deep-muted))]">
                  {t("roles.managerVisualLabel")}
                </p>
                <span className="text-[11px] font-semibold tabular-nums text-[hsl(var(--landing-emerald-on-deep))]">
                  {t("roles.managerVisualValue")}
                </span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-[60%] rounded-full bg-[hsl(var(--landing-emerald))]" />
              </div>
              <p className="mt-2.5 text-[10px] text-[hsl(var(--landing-on-deep-muted))]">
                {t("roles.managerVisualSub")}
              </p>
            </div>

            <div className="mt-auto pt-7">
              <Button asChild size="lg" className="min-h-12 w-full rounded-xl px-5 text-[14px] font-semibold sm:w-auto">
                <a href={withLang("/app/auth?mode=signup")} className="gap-2">
                  {t("roles.managerCta")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </Button>
            </div>
          </article>

          {/* Member — warm paper receipt */}
          <article className="landing-surface landing-card-hover flex flex-col overflow-hidden rounded-[1.8rem] p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[hsl(var(--landing-amber))]">
                  {t("roles.memberEyebrow")}
                </p>
                <h3 className="landing-heading mt-3 text-balance font-heading text-[1.65rem] font-semibold leading-[1.15] text-[hsl(var(--landing-ink))] sm:text-[1.9rem]">
                  {t("roles.memberTitle")}
                </h3>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[hsl(var(--landing-amber-soft))] text-[hsl(var(--landing-amber))]">
                <UsersRound className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>

            <p className="mt-3 max-w-lg text-[13px] leading-6 text-[hsl(var(--landing-slate))]">
              {t("roles.memberBody")}
            </p>

            <ul className="mt-6 space-y-3">
              {["roles.p1", "roles.p2", "roles.p3", "roles.p4"].map((key) => (
                <CheckRow key={key}>{t(key)}</CheckRow>
              ))}
            </ul>

            <div className="mt-7 rounded-2xl border border-dashed border-[hsl(var(--landing-line-strong))] bg-[hsl(var(--landing-paper-deep))] p-4">
              <div className="flex items-start justify-between gap-3 border-b border-dashed border-[hsl(var(--landing-line-strong))] pb-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[hsl(var(--landing-muted))]">
                    {t("roles.memberVisualLabel")}
                  </p>
                  <p className="mt-1 font-heading text-[1.7rem] font-semibold tabular-nums leading-none text-[hsl(var(--landing-emerald-ink))]">
                    ৳955
                  </p>
                  <p className="mt-1 text-[10px] text-[hsl(var(--landing-muted))]">
                    {t("roles.memberVisualSub")}
                  </p>
                </div>
                <span className="rounded-full border border-[hsl(var(--landing-emerald)/0.25)] bg-[hsl(var(--landing-emerald-soft))] px-2.5 py-1 text-[9px] font-semibold text-[hsl(var(--landing-emerald-ink))]">
                  {t("hero.member1")}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between text-[10px]">
                <span className="text-[hsl(var(--landing-muted))]">{t("roles.memberVisualMeta")}</span>
                <span className="font-semibold tabular-nums text-[hsl(var(--landing-ink))]">৳10,000</span>
              </div>
              <p className="mt-2 text-[9px] text-[hsl(var(--landing-muted))]">{t("roles.memberVisualNote")}</p>
            </div>

            <div className="mt-auto pt-7">
              <Button
                asChild
                variant="outline"
                size="lg"
                className="min-h-12 w-full rounded-xl border-[hsl(var(--landing-line-strong))] px-5 text-[14px] font-semibold text-[hsl(var(--landing-ink))] sm:w-auto"
              >
                <a href={withLang("/app/auth")}>{t("roles.memberCta")}</a>
              </Button>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

const cycleMembers = [
  { name: "hero.member1", meals: 90, cost: "9,045", deposit: "10,000", balance: 955 },
  { name: "hero.member2", meals: 80, cost: "8,415", deposit: "8,000", balance: -415 },
  { name: "hero.member3", meals: 75, cost: "8,100", deposit: "7,500", balance: -600 },
  { name: "hero.member4", meals: 55, cost: "6,840", deposit: "6,000", balance: -840 },
] as const;

function BalanceCell({ balance }: { balance: number }) {
  const { t } = useI18n();
  const refund = balance >= 0;

  return (
    <div className="sm:text-right">
      <p className={cn("text-[11px] font-semibold tabular-nums", refund ? "text-[hsl(var(--landing-emerald-ink))]" : "text-[hsl(var(--landing-amber))]")}>
        {refund ? "+" : "−"}৳{Math.abs(balance)}
      </p>
      <p className="text-[9px] text-[hsl(var(--landing-muted))]">{refund ? t("cycle.getsBack") : t("cycle.paysIn")}</p>
    </div>
  );
}

function CycleLedger() {
  const { t } = useI18n();

  return (
    <div className="landing-surface overflow-hidden rounded-3xl">
      <div className="relative overflow-hidden bg-[hsl(var(--landing-deep))] p-5 text-[hsl(var(--landing-on-deep))] sm:p-6">
        <div aria-hidden="true" className="absolute -right-16 -top-20 h-52 w-52 rounded-full bg-[hsl(var(--landing-emerald)/0.18)] blur-3xl" />
        <div className="relative">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-heading text-[15px] font-semibold text-[hsl(var(--landing-on-deep))] sm:text-base">
                {t("cycle.sheetTitle")}
              </p>
              <p className="mt-1 text-[10px] text-[hsl(var(--landing-on-deep-muted))]">{t("cycle.sheetSub")}</p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[hsl(var(--landing-emerald-on-deep)/0.35)] bg-[hsl(var(--landing-emerald)/0.14)] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-[hsl(var(--landing-emerald-on-deep))]">
              <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--landing-emerald-on-deep))]" aria-hidden="true" />
              {t("cycle.closed")}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2">
            {[
              { label: "cycle.mealExpenses", value: "৳18,900" },
              { label: "cycle.totalMeals", value: "300" },
              { label: "cycle.mealRate", value: "৳63.00" },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-xl border border-white/10 bg-white/[0.045] px-2.5 py-2.5">
                <p className="text-[8px] uppercase tracking-[0.1em] text-[hsl(var(--landing-on-deep-muted))] sm:text-[9px]">{t(label)}</p>
                <p className="mt-1 font-heading text-[13px] font-semibold tabular-nums text-[hsl(var(--landing-on-deep))] sm:text-[15px]">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <div className="rounded-xl border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-paper-deep))] px-3 py-2.5 text-[10px] leading-5 text-[hsl(var(--landing-slate))] sm:text-[11px]">
          {t("cycle.formulaMeal")}
          <span className="mt-0.5 block text-[9px] text-[hsl(var(--landing-muted))] sm:text-[10px]">
            {t("cycle.formulaUtility")}
          </span>
        </div>

        <div className="mt-4 hidden grid-cols-[1.35fr_0.7fr_1fr_1fr_1.2fr] gap-2 border-b border-[hsl(var(--landing-line))] pb-2 text-[9px] font-semibold uppercase tracking-[0.1em] text-[hsl(var(--landing-muted))] sm:grid">
          <span>{t("cycle.member")}</span>
          <span className="text-right">{t("cycle.meals")}</span>
          <span className="text-right">{t("cycle.cost")}</span>
          <span className="text-right">{t("cycle.deposit")}</span>
          <span className="text-right">{t("cycle.balance")}</span>
        </div>

        <div className="divide-y divide-[hsl(var(--landing-line))]">
          {cycleMembers.map(({ name, meals, cost, deposit, balance }) => (
            <div key={name} className="grid gap-1 py-2.5 sm:grid-cols-[1.35fr_0.7fr_1fr_1fr_1.2fr] sm:items-center sm:gap-2">
              <p className="text-[11px] font-semibold text-[hsl(var(--landing-ink))] sm:text-xs">{t(name)}</p>
              <div className="flex items-center justify-between gap-3 sm:contents">
                <p className="text-[10px] text-[hsl(var(--landing-muted))] sm:hidden">
                  {meals} {t("cycle.mealsLower")} · {t("cycle.costLower")} ৳{cost} · {t("cycle.depositLower")} ৳{deposit}
                </p>
                <p className="hidden text-right text-[11px] tabular-nums text-[hsl(var(--landing-slate))] sm:block">{meals}</p>
                <p className="hidden text-right text-[11px] tabular-nums text-[hsl(var(--landing-slate))] sm:block">৳{cost}</p>
                <p className="hidden text-right text-[11px] tabular-nums text-[hsl(var(--landing-slate))] sm:block">৳{deposit}</p>
                <BalanceCell balance={balance} />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[hsl(var(--landing-amber)/0.25)] bg-[hsl(var(--landing-amber-soft))] px-3 py-2.5">
          <span className="text-[10px] font-medium text-[hsl(var(--landing-amber))]">{t("cycle.fundShortLabel")}</span>
          <span className="text-[11px] font-semibold tabular-nums text-[hsl(var(--landing-amber))]">{t("cycle.fundShortValue")}</span>
        </div>

        <p className="mt-3 text-[9px] text-[hsl(var(--landing-muted))]">{t("cycle.sampleNote")}</p>
      </div>
    </div>
  );
}

export function CycleSection() {
  const { t } = useI18n();
  const revealRef = useReveal();

  const steps = [
    { title: "cycle.step1Title", body: "cycle.step1Body" },
    { title: "cycle.step2Title", body: "cycle.step2Body" },
    { title: "cycle.step3Title", body: "cycle.step3Body" },
    { title: "cycle.step4Title", body: "cycle.step4Body" },
  ];

  return (
    <section
      id="showcase"
      aria-labelledby="showcase-heading"
      className="scroll-mt-32 border-y border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-paper-deep)/0.55)] py-12 sm:py-20 lg:scroll-mt-24 lg:py-24"
    >
      <div ref={revealRef} className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow={t("cycle.kicker")}
              title={t("cycle.title")}
              body={t("cycle.body")}
            />

            <ol className="mt-8 space-y-0">
              {steps.map(({ title, body }, index) => (
                <li key={title} className="relative flex gap-4 pb-6 last:pb-0">
                  {index < steps.length - 1 ? (
                    <span aria-hidden="true" className="absolute left-[1.15rem] top-10 h-[calc(100%-2.5rem)] w-px bg-[hsl(var(--landing-line-strong))]" />
                  ) : null}
                  <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card))] font-heading text-sm font-semibold text-[hsl(var(--landing-emerald-ink))] shadow-sm">
                    {index + 1}
                  </span>
                  <div className="pt-0.5">
                    <h3 className="text-[15px] font-semibold text-[hsl(var(--landing-ink))]">{t(title)}</h3>
                    <p className="mt-1.5 text-[13px] leading-6 text-[hsl(var(--landing-slate))]">{t(body)}</p>
                  </div>
                </li>
              ))}
            </ol>

            <p className="mt-6 flex items-start gap-2 rounded-xl border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card)/0.65)] px-3 py-2.5 text-[11px] leading-5 text-[hsl(var(--landing-slate))]">
              <Scale className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--landing-emerald-ink))]" aria-hidden="true" />
              {t("cycle.mathNote")}
            </p>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <CycleLedger />
          </div>
        </div>
      </div>
    </section>
  );
}

const trustItems = [
  { icon: LockKeyhole, title: "trust.membersTitle", body: "trust.membersBody" },
  { icon: Link2, title: "trust.shareTitle", body: "trust.shareBody" },
  { icon: Download, title: "trust.exportTitle", body: "trust.exportBody" },
  { icon: WifiOff, title: "trust.offlineTitle", body: "trust.offlineBody" },
] as const;

export function TrustSection() {
  const { t } = useI18n();
  const revealRef = useReveal();

  return (
    <section aria-labelledby="trust-heading" className="py-12 sm:py-20 lg:py-24">
      <div ref={revealRef} className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-4">
            <SectionHeading
              eyebrow={t("trust.kicker")}
              title={t("trust.title")}
              body={t("trust.body")}
            />
            <p className="mt-5 flex items-start gap-2 text-[11px] leading-5 text-[hsl(var(--landing-muted))]">
              <UsersRound className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--landing-emerald-ink))]" aria-hidden="true" />
              {t("trust.footnote")}
            </p>
          </div>

          <div className="grid gap-x-8 gap-y-0 sm:grid-cols-2 lg:col-span-8">
            {trustItems.map(({ icon: Icon, title, body }) => (
              <div key={title} className="border-t border-[hsl(var(--landing-line-strong))] py-5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[hsl(var(--landing-emerald-soft))] text-[hsl(var(--landing-emerald-ink))]">
                  <Icon className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                </span>
                <h3 className="mt-3 text-[14px] font-semibold text-[hsl(var(--landing-ink))]">{t(title)}</h3>
                <p className="mt-1.5 max-w-sm text-[12px] leading-6 text-[hsl(var(--landing-slate))]">{t(body)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
