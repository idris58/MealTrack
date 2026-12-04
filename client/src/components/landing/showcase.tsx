import {
  Check,
  FileImage,
  FileSpreadsheet,
  FileText,
  Link2,
  UsersRound,
  Wallet,
} from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { SectionHeading, useReveal } from "./primitives";

const weekColumns = [
  { day: "14", breakfast: "4", lunch: "4", dinner: "3.5" },
  { day: "15", breakfast: "4", lunch: "4", dinner: "4" },
  { day: "16", breakfast: "3.5", lunch: "4", dinner: "3" },
  { day: "17", breakfast: "4", lunch: "4", dinner: "4" },
  { day: "18", breakfast: "3", lunch: "3.5", dinner: "3" },
  { day: "19", breakfast: "4", lunch: "4", dinner: "4" },
  { day: "20", breakfast: "4", lunch: "3.5", dinner: "3.5" },
];

const mealRows = [
  { key: "show.breakfast", values: weekColumns.map((day) => day.breakfast) },
  { key: "show.lunch", values: weekColumns.map((day) => day.lunch) },
  { key: "show.dinner", values: weekColumns.map((day) => day.dinner) },
] as const;

const depositRows = [
  { name: "hero.member1", amount: "৳10,000", when: "show.today" },
  { name: "hero.member2", amount: "৳8,000", when: "show.yesterday" },
  { name: "hero.member3", amount: "৳7,500", when: "show.earlier" },
] as const;

const settlementRows = [
  { name: "hero.member1", balance: "+৳955", refund: true },
  { name: "hero.member2", balance: "−৳415", refund: false },
  { name: "hero.member3", balance: "−৳600", refund: false },
  { name: "hero.member4", balance: "−৳840", refund: false },
] as const;

function CardTitle({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h3 className="landing-heading text-[1.05rem] font-semibold leading-snug text-[hsl(var(--landing-ink))] sm:text-lg">
        {title}
      </h3>
      <p className="mt-2 text-[13px] leading-6 text-[hsl(var(--landing-slate))]">{body}</p>
    </div>
  );
}

function MealCalendar() {
  const { t } = useI18n();

  return (
    <div aria-hidden="true" className="mt-5 rounded-2xl border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-paper-deep))] p-3 sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[hsl(var(--landing-muted))]">
          {t("show.weekLabel")}
        </p>
        <p className="text-[10px] text-[hsl(var(--landing-muted))]">{t("show.weekMembers")}</p>
      </div>

      <div className="mt-3 grid grid-cols-[3.7rem_repeat(7,minmax(0,1fr))] gap-1">
        <span />
        {weekColumns.map(({ day }) => (
          <span key={day} className="pb-1 text-center text-[9px] text-[hsl(var(--landing-muted))]">
            {day}
          </span>
        ))}

        {mealRows.map(({ key, values }) => (
          <div key={key} className="contents">
            <span className="flex items-center text-[9px] font-medium text-[hsl(var(--landing-muted))]">
              {t(key)}
            </span>
            {values.map((value, index) => {
              const filled = Number(value) >= 3.5;
              return (
                <span
                  key={`${key}-${index}`}
                  className={cn(
                    "flex h-7 items-center justify-center rounded-md border text-[9px] font-semibold tabular-nums",
                    filled
                      ? "border-[hsl(var(--landing-emerald)/0.28)] bg-[hsl(var(--landing-emerald-soft))] text-[hsl(var(--landing-emerald-ink))]"
                      : "border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card))] text-[hsl(var(--landing-muted))]",
                  )}
                >
                  {value}
                </span>
              );
            })}
          </div>
        ))}
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-[9px] text-[hsl(var(--landing-muted))]">
        <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--landing-emerald))]" />
        {t("show.halfLegend")}
      </p>
    </div>
  );
}

export function ShowcaseSection() {
  const { t } = useI18n();
  const revealRef = useReveal();

  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="scroll-mt-32 py-12 sm:py-20 lg:scroll-mt-24 lg:py-24"
    >
      <div ref={revealRef} className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={t("show.kicker")}
          title={t("show.title")}
          body={t("show.body")}
          className="max-w-2xl"
        />

        <div className="mt-9 grid gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-12">
          {/* Meal logging — the large primary panel */}
          <article className="landing-surface landing-card-hover flex flex-col rounded-3xl p-5 sm:p-6 lg:col-span-7">
            <div className="flex items-start justify-between gap-4">
              <CardTitle title={t("show.mealTitle")} body={t("show.mealBody")} />
              <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[hsl(var(--landing-emerald-soft))] text-[hsl(var(--landing-emerald-ink))] sm:flex">
                <UsersRound className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <MealCalendar />
          </article>

          {/* Deposits */}
          <article className="landing-surface landing-card-hover flex flex-col rounded-3xl p-5 sm:p-6 lg:col-span-5">
            <div className="flex items-start justify-between gap-4">
              <CardTitle title={t("show.depositsTitle")} body={t("show.depositsBody")} />
              <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[hsl(var(--landing-emerald-soft))] text-[hsl(var(--landing-emerald-ink))] sm:flex">
                <Wallet className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>

            <div aria-hidden="true" className="mt-5 rounded-2xl border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-paper-deep))] p-3">
              <div className="space-y-2">
                {depositRows.map(({ name, amount, when }) => (
                  <div key={name} className="flex items-center justify-between gap-3 rounded-xl border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card))] px-3 py-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--landing-emerald-soft))] text-[9px] font-bold text-[hsl(var(--landing-emerald-ink))]">
                        {t(name).slice(0, 1)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-semibold text-[hsl(var(--landing-ink))]">{t(name)}</p>
                        <p className="text-[9px] text-[hsl(var(--landing-muted))]">{t(when)}</p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] font-semibold tabular-nums text-[hsl(var(--landing-emerald-ink))]">
                      +{amount}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[hsl(var(--landing-line))] pt-2.5 text-[10px]">
                <span className="text-[hsl(var(--landing-muted))]">{t("show.runningBalance")}</span>
                <span className="font-semibold tabular-nums text-[hsl(var(--landing-ink))]">৳25,500</span>
              </div>
            </div>
          </article>

          {/* Bazar — the one real photograph */}
          <article className="landing-surface landing-card-hover flex flex-col overflow-hidden rounded-3xl lg:col-span-5">
            <div className="relative">
              <img
                src="/hero-meal.jpg"
                alt={t("show.bazarPhotoAlt")}
                width={938}
                height={572}
                loading="lazy"
                decoding="async"
                className="aspect-[16/9] w-full object-cover"
              />
              <span className="absolute bottom-3 left-3 rounded-full border border-white/20 bg-[hsl(var(--landing-deep)/0.78)] px-3 py-1 text-[10px] font-semibold text-white backdrop-blur-sm">
                {t("show.bazarChip")}
              </span>
            </div>
            <div className="p-5 sm:p-6">
              <CardTitle title={t("show.bazarTitle")} body={t("show.bazarBody")} />
            </div>
          </article>

          {/* Meal rate */}
          <article className="landing-surface landing-card-hover flex flex-col rounded-3xl p-5 sm:p-6 lg:col-span-7">
            <CardTitle title={t("show.rateTitle")} body={t("show.rateBody")} />

            <div aria-hidden="true" className="mt-5 rounded-2xl border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-paper-deep))] p-4">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1.5">
                <span className="font-heading text-[1.55rem] font-semibold tabular-nums leading-none text-[hsl(var(--landing-ink))] sm:text-[1.65rem]">৳18,900</span>
                <span className="text-sm text-[hsl(var(--landing-muted))]">÷</span>
                <span className="font-heading text-[1.55rem] font-semibold tabular-nums leading-none text-[hsl(var(--landing-ink))] sm:text-[1.65rem]">300</span>
                <span className="hidden text-sm text-[hsl(var(--landing-muted))] sm:inline">=</span>
                <span className="flex w-full items-baseline gap-x-2.5 sm:w-auto">
                  <span className="text-sm text-[hsl(var(--landing-muted))] sm:hidden">=</span>
                  <span className="font-heading text-[1.55rem] font-semibold tabular-nums leading-none text-[hsl(var(--landing-emerald-ink))] sm:text-[1.65rem]">৳63.00</span>
                  <span className="text-[11px] text-[hsl(var(--landing-muted))]">{t("show.perMeal")}</span>
                </span>
              </div>
              <div className="mt-3 hidden grid-cols-3 gap-2 text-[10px] text-[hsl(var(--landing-muted))] sm:grid">
                <span>{t("show.mealCosts")}</span>
                <span className="text-center">{t("show.totalMeals")}</span>
                <span className="text-right">{t("show.mealRateLabel")}</span>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-[10px] text-[hsl(var(--landing-muted))]">
                  <span>{t("show.costMix")}</span>
                  <span className="tabular-nums">58% / 42%</span>
                </div>
                <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-[hsl(var(--landing-line))]">
                  <span className="w-[58%] bg-[hsl(var(--landing-emerald))]" />
                  <span className="w-[42%] bg-[hsl(var(--landing-amber)/0.55)]" />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[9px] text-[hsl(var(--landing-muted))]">
                  <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--landing-emerald))]" />{t("show.mealCosts")} ৳18,900</span>
                  <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--landing-amber)/0.55)]" />{t("show.utilities")} ৳13,500</span>
                </div>
              </div>
            </div>
          </article>

          {/* Settlement */}
          <article className="landing-surface landing-card-hover flex flex-col rounded-3xl p-5 sm:p-6 lg:col-span-6">
            <CardTitle title={t("show.settleTitle")} body={t("show.settleBody")} />

            <div aria-hidden="true" className="mt-5 rounded-2xl border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-paper-deep))] p-3">
              <div className="flex items-center justify-between pb-2 text-[9px] uppercase tracking-[0.12em] text-[hsl(var(--landing-muted))]">
                <span>{t("show.member")}</span>
                <span>{t("show.balance")}</span>
              </div>
              <div className="space-y-1.5">
                {settlementRows.map(({ name, balance, refund }) => (
                  <div key={name} className="flex items-center justify-between rounded-lg border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card))] px-2.5 py-1.5">
                    <span className="text-[10px] font-medium text-[hsl(var(--landing-ink))]">{t(name)}</span>
                    <span className={cn("text-[10px] font-semibold tabular-nums", refund ? "text-[hsl(var(--landing-emerald-ink))]" : "text-[hsl(var(--landing-amber))]")}>
                      {balance}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-[hsl(var(--landing-line))] pt-2 text-[10px]">
                <span className="text-[hsl(var(--landing-muted))]">{t("hero.fundShort")}</span>
                <span className="font-semibold tabular-nums text-[hsl(var(--landing-amber))]">৳900</span>
              </div>
            </div>
          </article>

          {/* Reports + read-only share links */}
          <article className="landing-surface landing-card-hover flex flex-col rounded-3xl p-5 sm:p-6 lg:col-span-6">
            <CardTitle title={t("show.reportsTitle")} body={t("show.reportsBody")} />

            <div aria-hidden="true" className="mt-5 rounded-2xl border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-paper-deep))] p-3">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { icon: FileText, label: "PDF" },
                  { icon: FileSpreadsheet, label: "Excel" },
                  { icon: FileImage, label: "PNG" },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center justify-center gap-1.5 rounded-lg border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card))] px-2 py-2 text-[9px] font-semibold text-[hsl(var(--landing-ink))]">
                    <Icon className="h-3.5 w-3.5 text-[hsl(var(--landing-emerald-ink))]" />
                    {label}
                  </div>
                ))}
              </div>
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card))] px-2.5 py-2">
                <Link2 className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--landing-emerald-ink))]" />
                <span className="min-w-0 flex-1 truncate font-mono text-[9px] text-[hsl(var(--landing-slate))]">
                  {t("show.linkValue")}
                </span>
                <span className="shrink-0 rounded-full bg-[hsl(var(--landing-emerald-soft))] px-2 py-0.5 text-[8px] font-semibold text-[hsl(var(--landing-emerald-ink))]">
                  {t("show.readOnly")}
                </span>
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-[9px] text-[hsl(var(--landing-muted))]">
                <Check className="h-3 w-3 text-[hsl(var(--landing-emerald-ink))]" />
                {t("show.noEdit")}
              </p>
            </div>

            <div aria-hidden="true" className="mt-2 rounded-lg border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card))] px-2.5 py-2">
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[hsl(var(--landing-muted))]">
                {t("show.historyTitle")}
              </p>
              <div className="mt-1.5 space-y-1">
                {(["show.historyCycle1", "show.historyCycle2"] as const).map((key) => (
                  <div key={key} className="flex items-center justify-between gap-3 text-[9px] text-[hsl(var(--landing-slate))]">
                    <span>{t(key)}</span>
                    <span className="flex items-center gap-1 font-semibold text-[hsl(var(--landing-emerald-ink))]">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      {t("show.historyClosed")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

export function HowItWorksSection() {
  const { t } = useI18n();
  const revealRef = useReveal();

  const steps = [
    { title: "how.step1Title", body: "how.step1Body" },
    { title: "how.step2Title", body: "how.step2Body" },
    { title: "how.step3Title", body: "how.step3Body" },
  ];

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className="scroll-mt-32 border-y border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-paper-deep)/0.55)] py-12 sm:py-20 lg:scroll-mt-24 lg:py-24"
    >
      <div ref={revealRef} className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow={t("how.kicker")}
              title={t("how.title")}
              body={t("how.body")}
            />

            <ol className="mt-8 space-y-0">
              {steps.map(({ title, body }, index) => (
                <li key={title} className="relative flex gap-4 pb-7 last:pb-0">
                  {index < steps.length - 1 ? (
                    <span aria-hidden="true" className="absolute left-[1.15rem] top-10 h-[calc(100%-2.5rem)] w-px bg-[hsl(var(--landing-line-strong))]" />
                  ) : null}
                  <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[hsl(var(--landing-emerald)/0.3)] bg-[hsl(var(--landing-emerald-soft))] font-heading text-sm font-semibold text-[hsl(var(--landing-emerald-ink))]">
                    {index + 1}
                  </span>
                  <div className="pt-0.5">
                    <h3 className="text-[15px] font-semibold text-[hsl(var(--landing-ink))]">{t(title)}</h3>
                    <p className="mt-1.5 text-[13px] leading-6 text-[hsl(var(--landing-slate))]">{t(body)}</p>
                  </div>
                </li>
              ))}
            </ol>

            <p className="mt-7 flex items-center gap-2 rounded-xl border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card)/0.65)] px-3 py-2.5 text-[11px] leading-5 text-[hsl(var(--landing-slate))]">
              <UsersRound className="h-4 w-4 shrink-0 text-[hsl(var(--landing-emerald-ink))]" aria-hidden="true" />
              {t("how.footnote")}
            </p>
          </div>

          <div className="lg:col-span-7">
            <div className="landing-surface relative overflow-hidden rounded-3xl p-5 sm:p-7">
              <div aria-hidden="true" className="absolute -right-16 -top-20 h-52 w-52 rounded-full bg-[hsl(var(--landing-emerald)/0.1)] blur-3xl" />
              <div className="relative">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[hsl(var(--landing-emerald-soft))] text-[hsl(var(--landing-emerald-ink))]">
                      <UsersRound className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-heading text-[15px] font-semibold text-[hsl(var(--landing-ink))]">{t("hero.sampleMess")}</p>
                      <p className="text-[11px] text-[hsl(var(--landing-muted))]">{t("how.membersLabel")}</p>
                    </div>
                  </div>
                  <span className="rounded-full border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card-soft))] px-2.5 py-1 text-[10px] font-semibold text-[hsl(var(--landing-muted))]">
                    {t("how.inviteBadge")}
                  </span>
                </div>

                <div className="mt-6">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[hsl(var(--landing-muted))]">
                    {t("how.inviteLinkLabel")}
                  </p>
                  <div className="mt-2 flex items-center gap-2.5 rounded-xl border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-paper-deep))] px-3.5 py-3">
                    <Link2 className="h-4 w-4 shrink-0 text-[hsl(var(--landing-emerald-ink))]" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-[hsl(var(--landing-slate))] sm:text-xs">
                      {t("how.inviteLinkValue")}
                    </span>

                  </div>
                </div>

                <div className="mt-5 rounded-2xl border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card-soft))] p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex -space-x-2">
                      {["hero.member1", "hero.member2", "hero.member3"].map((name) => (
                        <span
                          key={name}
                          className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[hsl(var(--landing-card-soft))] bg-[hsl(var(--landing-emerald-soft))] text-[10px] font-bold text-[hsl(var(--landing-emerald-ink))]"
                          aria-hidden="true"
                        >
                          {t(name).slice(0, 1)}
                        </span>
                      ))}
                      <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[hsl(var(--landing-card-soft))] bg-[hsl(var(--landing-paper))] text-[10px] font-semibold text-[hsl(var(--landing-muted))]" aria-hidden="true">
                        +1
                      </span>
                    </div>
                    <span className="flex items-center gap-1.5 text-[10px] font-semibold text-[hsl(var(--landing-emerald-ink))]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("how.joined")}
                    </span>
                  </div>
                  <p className="mt-3 text-[11px] leading-5 text-[hsl(var(--landing-muted))]">
                    {t("how.inviteNote")}
                  </p>
                </div>

                <p className="mt-4 text-[10px] text-[hsl(var(--landing-muted))]">{t("how.sampleNote")}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
