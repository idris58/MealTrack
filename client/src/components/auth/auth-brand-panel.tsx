import { ShieldCheck } from "lucide-react";

import { useI18n } from "@/lib/i18n";

export function AuthBrandPanel() {
  const { t } = useI18n();

  return (
    <section className="hidden max-w-md flex-col gap-8 lg:flex">
      <div>
        <p className="landing-eyebrow">{t("auth.signInEyebrow")}</p>
        <p className="landing-heading mt-5 text-balance font-heading text-[2.05rem] font-semibold leading-[1.12] text-[hsl(var(--landing-ink))] xl:text-[2.3rem]">
          {t("auth.signInHeading")}
        </p>
        <p className="landing-body mt-4 max-w-sm text-[15px] leading-7">
          {t("auth.signInDescription")}
        </p>
      </div>
      <div className="landing-surface-soft flex items-start gap-3 rounded-2xl p-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[hsl(var(--landing-emerald-soft))] text-[hsl(var(--landing-emerald-ink))]">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        </span>
        <p className="text-sm leading-6 text-[hsl(var(--landing-muted))]">
          {t("auth.signInSecureNote")}
        </p>
      </div>
    </section>
  );
}
