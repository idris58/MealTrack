import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { CapabilityStrip, HeroSection } from "@/components/landing/hero";
import { HowItWorksSection, ShowcaseSection } from "@/components/landing/showcase";
import { CycleSection, RolesSection, TrustSection } from "@/components/landing/roles-cycle";
import { FaqSection, FinalCta, LandingFooter } from "@/components/landing/closing";
import {
  BrandLockup,
  InteractiveLocaleSwitch,
  InteractiveThemeToggle,
  StaticLocaleSwitch,
  StaticThemeToggle,
} from "@/components/landing/primitives";

const navLinks = [
  { href: "#features", key: "nav.features" },
  { href: "#how-it-works", key: "nav.howItWorks" },
  { href: "#showcase", key: "nav.cycle" },
  { href: "#faq", key: "nav.faq" },
] as const;

const mobileNavLinks = navLinks.filter(({ key }) => key !== "nav.cycle");

export default function LandingPage({ seoStatic = false }: { seoStatic?: boolean }) {
  const { t, locale } = useI18n();
  const [scrolled, setScrolled] = useState(false);

  const withLang = (url: string): string => {
    if (!seoStatic || locale !== "bn") return url;
    return url.includes("?") ? `${url}&lang=bn` : `${url}?lang=bn`;
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      id="top"
      className="landing-page min-h-screen overflow-x-clip font-sans text-[hsl(var(--landing-slate))] selection:bg-[hsl(var(--landing-emerald)/0.2)]"
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[hsl(var(--landing-card))] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-[hsl(var(--landing-ink))] focus:shadow-lg"
      >
        {t("nav.skipToContent")}
      </a>

      <header
        data-seo-header
        className={cn("landing-header sticky top-0 z-40 border-b border-transparent", scrolled && "is-scrolled")}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
          <BrandLockup hideWordmarkOnTiny />

          <nav aria-label={t("nav.productAria")} className="hidden items-center gap-6 lg:flex">
            {navLinks.map(({ href, key }) => (
              <a
                key={href}
                href={href}
                className="rounded-md py-2 text-[13px] font-medium text-[hsl(var(--landing-slate))] transition-colors hover:text-[hsl(var(--landing-ink))]"
              >
                {t(key)}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden lg:block">
              {seoStatic ? <StaticLocaleSwitch locale={locale} /> : <InteractiveLocaleSwitch />}
            </div>
            {seoStatic ? <StaticThemeToggle /> : <InteractiveThemeToggle />}

            <Button asChild variant="ghost" size="sm" className="hidden min-h-11 rounded-lg px-3 text-[13px] text-[hsl(var(--landing-slate))] lg:inline-flex">
              <a href={withLang("/app/auth")}>{t("nav.signIn")}</a>
            </Button>
            <a
              href={withLang("/app/auth")}
              aria-label={t("nav.signIn")}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[hsl(var(--landing-line))] bg-[hsl(var(--landing-card-soft))] text-[hsl(var(--landing-slate))] transition-colors hover:text-[hsl(var(--landing-ink))] lg:hidden"
            >
              <UserRound className="h-4 w-4" aria-hidden="true" />
            </a>

            <Button asChild size="sm" className="min-h-11 rounded-xl px-3 text-[12px] font-semibold sm:px-4 sm:text-[13px]">
              <a href={withLang("/app/auth?mode=signup")}>
                <span className="sm:hidden">{t("nav.createMessShort")}</span>
                <span className="hidden sm:inline">{t("nav.createMess")}</span>
              </a>
            </Button>
          </div>
        </div>

        <div className="border-t border-[hsl(var(--landing-line))] lg:hidden">
          <nav aria-label={t("nav.sectionsAria")} className="mx-auto flex min-h-12 max-w-6xl items-center gap-5 overflow-x-auto px-4 sm:px-6">
            {mobileNavLinks.map(({ href, key }) => (
              <a
                key={href}
                href={href}
                className="inline-flex min-h-11 shrink-0 items-center px-0.5 text-[12px] font-medium text-[hsl(var(--landing-slate))] transition-colors hover:text-[hsl(var(--landing-ink))]"
              >
                {t(key)}
              </a>
            ))}
            <div className="ml-auto shrink-0">
              {seoStatic ? <StaticLocaleSwitch locale={locale} /> : <InteractiveLocaleSwitch />}
            </div>
          </nav>
        </div>
      </header>

      <main id="main">
        <HeroSection withLang={withLang} />
        <CapabilityStrip />
        <ShowcaseSection />
        <HowItWorksSection />
        <RolesSection withLang={withLang} />
        <CycleSection />
        <TrustSection />
        <FaqSection staticMode={seoStatic} />
        <FinalCta withLang={withLang} />
      </main>

      <LandingFooter withLang={withLang} locale={locale} />
    </div>
  );
}
