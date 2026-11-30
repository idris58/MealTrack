/** Derived-only helpers shared by the premium Meals page surfaces. */

import { formatMealCount } from '@/lib/display-format';

export type MealEntryLike = { count: number; date?: string; memberId?: string; id?: string };

export function mealHeatClass(count: number): string {
  if (count <= 0) return 'bg-muted/60 text-muted-foreground/70';
  if (count < 1) return 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-200';
  if (count < 2) return 'bg-emerald-500/20 text-emerald-900 dark:text-emerald-100';
  if (count < 3) return 'bg-emerald-500/35 text-emerald-950 dark:text-emerald-50';
  return 'bg-emerald-500/60 text-emerald-950 dark:text-white';
}

export function sumMeals(logs: readonly MealEntryLike[], dateKey?: string) {
  return logs.reduce((sum, log) => {
    if (dateKey && log.date !== dateKey) return sum;
    return sum + (Number.isFinite(log.count) ? log.count : 0);
  }, 0);
}

export function displayMealCount(count: number) {
  return formatMealCount(count);
}
