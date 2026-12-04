import { ArrowRight, Plus } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { useI18n, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { BrandLockup, SectionHeading, useReveal } from "./primitives";

const faqKeys = [1, 2, 3, 4, 5, 6] as const;

function StaticFaq({ staticMode }: { staticMode: boolean }) {
  const { t } = useI18n();

  if (staticMode) {
    return (
      <div data-seo-faq className="landing-surface overflow-hidden rounded-3xl">
        {faqKeys.map((index) => {
          const question = t(`faq.q${index}`);
          const answer = t(`faq.a${index}`);
          return (
            <details key={index} className="landing-details group border-b border-[hsl(var(--landing-line))] last:border-b-0">
              <summary className="landing-plain-summary flex min-h-14 cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left">
                <span className="text-[13px] font-semibold leading-6 text-[hsl(var(--landing-ink))] sm:text-sm">
                  {question}
                </span>
                <Plus
                  className="landing-plus h-4 w-4 shrink-0 text-[hsl(var(--landing-emerald-ink))] transition-transform duration-200"
                  aria-hidden="true"
                />
              </summary>
              <div
                className="landing-faq-answer px-5 pb-5 pr-10 text-[13px] leading-6 text-[hsl(var(--landing-slate))]"
                id={`faq-answer-${index}`}
              >
                {answer}
              </div>
            </details>
          );
        })}
      </div>
    );
  }

  return (
    <Accordion type="single" collapsible className="landing-surface w-full overflow-hidden rounded-3xl border-0">
      {faqKeys.map((index) => (
        <AccordionItem
          key={index}
          value={`faq-${index}`}
          className="border-b border-[hsl(var(--landing-line))] px-5 last:border-b-0"
        >
          <AccordionTrigger className="group min-h-14 py-4 text-left hover:no-underline [&>svg]:hidden">
            <span className="flex w-full items-center justify-between gap-4">
              <span className="text-[13px] font-semibold leading-6 text-[hsl(var(--landing-ink))] sm:text-sm">
                {t(`faq.q${index}`)}
              </span>
              <Plus
                className="landing-faq-plus h-4 w-4 shrink-0 text-[hsl(var(--landing-emerald-ink))] transition-transform duration-200 group-data-[state=open]:rotate-45"
                aria-hidden="true"
              />
            </span>
          </AccordionTrigger>
          <AccordionContent className="pr-8 text-[13px] leading-6 text-[hsl(var(--landing-slate))]">
            {t(`faq.a${index}`)}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

export function FaqSection({ staticMode }: { staticMode: boolean }) {
  const { t } = useI18n();
  const revealRef = useReveal();

  return (
    <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-32 py-12 sm:py-20 lg:scroll-mt-24 lg:py-24">
      <div ref={revealRef} className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-4">
            <SectionHeading
              eyebrow={t("faq.kicker")}
              title={t("faq.title")}
              body={t("faq.body")}
            />
            <p className="mt-5 max-w-xs text-[11px] leading-5 text-[hsl(var(--landing-muted))]">
              {t("faq.note")}
            </p>
          </div>
          <div className="min-w-0 lg:col-span-8">
            <StaticFaq staticMode={staticMode} />
          </div>
        </div>
      </div>
    </section>
  );
}

export function FinalCta({ withLang }: { withLang: (url: string) => string }) {
  const { t } = useI18n();
  const revealRef = useReveal();

  return (
    <section aria-labelledby="cta-heading" className="pb-14 pt-4 sm:pb-20 sm:pt-6">
      <div ref={revealRef} className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="landing-dark relative overflow-hidden rounded-[2rem] px-6 py-12 text-center sm:px-10 sm:py-16">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:44px_44px]" />
          <p className="relative text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--landing-emerald-on-deep))]">
            {t("cta.kicker")}
          </p>
          <h2
            id="cta-heading"
            className="landing-heading relative mx-auto mt-4 max-w-3xl text-balance font-heading text-[1.9rem] font-semibold leading-[1.12] text-[hsl(var(--landing-on-deep))] sm:text-[2.6rem] lg:text-[3rem]"
          >
            {t("cta.title")}
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-[14px] leading-7 text-[hsl(var(--landing-on-deep-muted))] sm:text-[15px]">
            {t("cta.sub")}
          </p>
          <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              asChild
              size="lg"
              className="min-h-12 w-full rounded-xl px-6 text-[15px] font-semibold shadow-[0_14px_34px_-16px_hsl(var(--landing-emerald)/0.9)] sm:w-auto"
            >
              <a href={withLang("/app/auth?mode=signup")} className="gap-2">
                {t("cta.button")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </Button>
            <a
              href={withLang("/app/auth")}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-white/20 bg-white/5 px-6 text-[14px] font-semibold text-[hsl(var(--landing-on-deep))] transition-colors hover:bg-white/10 sm:w-auto"
            >
              {t("cta.signIn")}
            </a>
          </div>
          <p className="relative mt-4 text-[11px] text-[hsl(var(--landing-on-deep-muted))]">
            {t("cta.micro")}
          </p>
        </div>
      </div>
    </section>
  );
}

export function LandingFooter({
  withLang,
  locale,
}: {
  withLang: (url: string) => string;
  locale: Locale;
}) {
  const { t } = useI18n();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-paper-deep)/0.7)] py-10 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <BrandLockup compact />
            <p className="mt-3 max-w-xs text-[12px] leading-6 text-[hsl(var(--landing-slate))]">
              {t("footer.brandLine")}
            </p>
            <p className="mt-3 text-[10px] text-[hsl(var(--landing-muted))]">
              {t("footer.reassurance")}
            </p>
          </div>

          <nav aria-label={t("nav.productAria")} className="lg:col-span-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[hsl(var(--landing-muted))]">
              {t("footer.product")}
            </p>
            <ul className="mt-3 space-y-2.5 text-[12px]">
              <li><a href="#features" className="landing-link inline-flex min-h-6 min-w-6 items-center">{t("footer.features")}</a></li>
              <li><a href="#showcase" className="landing-link inline-flex min-h-6 min-w-6 items-center">{t("footer.oneCycle")}</a></li>
              <li><a href="#how-it-works" className="landing-link inline-flex min-h-6 min-w-6 items-center">{t("footer.howItWorks")}</a></li>
              <li><a href="#faq" className="landing-link inline-flex min-h-6 min-w-6 items-center">{t("footer.faq")}</a></li>
            </ul>
          </nav>

          <nav aria-label={t("nav.accountAria")} className="lg:col-span-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[hsl(var(--landing-muted))]">
              {t("footer.account")}
            </p>
            <ul className="mt-3 space-y-2.5 text-[12px]">
              <li><a href={withLang("/app/auth?mode=signup")} className="landing-link inline-flex min-h-6 min-w-6 items-center">{t("footer.createMess")}</a></li>
              <li><a href={withLang("/app/auth")} className="landing-link inline-flex min-h-6 min-w-6 items-center">{t("footer.signIn")}</a></li>
            </ul>
          </nav>

          <nav aria-label={t("footer.language")} className="lg:col-span-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[hsl(var(--landing-muted))]">
              {t("footer.language")}
            </p>
            <ul className="mt-3 space-y-2.5 text-[12px]">
              <li>
                <a
                  href="/"
                  hrefLang="en"
                  lang="en"
                  aria-current={locale === "en" ? "page" : undefined}
                  className={cn("landing-link inline-flex min-h-6 min-w-6 items-center", locale === "en" && "font-semibold text-[hsl(var(--landing-ink))]")}
                >
                  {t("footer.english")}
                </a>
              </li>
              <li>
                <a
                  href="/bn"
                  hrefLang="bn"
                  lang="bn"
                  aria-current={locale === "bn" ? "page" : undefined}
                  className={cn("landing-link inline-flex min-h-6 min-w-6 items-center", locale === "bn" && "font-semibold text-[hsl(var(--landing-ink))]")}
                >
                  {t("footer.bengali")}
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-9 flex flex-col items-center justify-between gap-2 border-t border-[hsl(var(--landing-line))] pt-5 text-[10px] text-[hsl(var(--landing-muted))] sm:flex-row">
          <p>© {year} MealTrack · {t("footer.rights")}</p>
          <p>{t("footer.madeFor")}</p>
        </div>
      </div>
    </footer>
  );
}
