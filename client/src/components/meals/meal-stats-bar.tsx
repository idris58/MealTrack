/**
 * Compact two-tile summary strip for the Meals page.
 * Scopes are explicit so "total" is never confused with a table footer.
 */

import { Utensils, UtensilsCrossed, type LucideIcon } from 'lucide-react';

import { formatMealCount } from '@/lib/display-format';
import { cn } from '@/lib/utils';

function StatTile({
  label, scope, value, icon: Icon, tone,
}: {
  label: string;
  scope: string;
  value: number;
  icon: LucideIcon;
  tone: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-md sm:gap-4 sm:p-5">
      <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12', tone)}>
        <Icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-0.5 font-heading text-2xl font-semibold leading-none tabular-nums sm:text-3xl">
          {formatMealCount(value)}
        </p>
        <p className="mt-1 text-[11px] text-muted-foreground">{scope}</p>
      </div>
    </div>
  );
}

export function MealStatsBar({ todayTotal, cycleTotal }: { todayTotal: number; cycleTotal: number }) {
  return (
    <section aria-label="Meal summary" className="grid grid-cols-2 gap-3 sm:gap-4">
      <StatTile
        label="Today's meals"
        scope="Logged today"
        value={todayTotal}
        icon={Utensils}
        tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
      />
      <StatTile
        label="Total meals"
        scope="This cycle"
        value={cycleTotal}
        icon={UtensilsCrossed}
        tone="bg-teal-500/10 text-teal-600 dark:text-teal-400"
      />
    </section>
  );
}
