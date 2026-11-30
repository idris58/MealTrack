import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { format, isToday } from 'date-fns';
import {
  CalendarDays, ChevronLeft, ChevronRight, LayoutGrid, Loader2, Rows3, Utensils,
} from 'lucide-react';

import { useIsMobile } from '@/hooks/use-mobile';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { mealHeatClass } from '@/components/meals/meal-types';

/**
 * Shared meal log view used by the meals, history, and shared pages.
 *
 *  • Month switcher is primary; "View all" spans every month with lazy paging.
 *  • Days view (default on phones) / Grid heatmap (default on desktop).
 *  • Member chips focus one person; totals always cover the labeled scope.
 *  • Public props are unchanged so History and Shared keep working as-is.
 */

export type MealLogTableMember = { id: string; name: string; avatar?: string | null };
export type MealLogTableEntry = { id?: string; memberId: string; date: string; count: number };

type Props = {
  members: MealLogTableMember[];
  mealLogs: MealLogTableEntry[];
  /** Newest first, same as the existing pages already pass. */
  days: Date[];
  onDayClick?: (day: Date) => void;
  renderLog?: (log: MealLogTableEntry) => ReactNode;
  totalMeals?: number;
  maxHeight?: string;
  tintedRows?: boolean;
};

const PAGE_SIZE = 30;
const fmt = (n: number) => `${Math.round(n * 1000) / 1000}`;
const cellKey = (date: string, memberId: string) => `${date}|${memberId}`;
const initials = (m: MealLogTableMember) => m.avatar || m.name.slice(0, 1).toUpperCase();
const currentYear = new Date().getFullYear();
const dayLabel = (d: Date) => format(d, d.getFullYear() === currentYear ? 'dd MMM' : 'dd MMM yyyy');

export function MealLogTable({
  members, mealLogs, days, onDayClick, renderLog, totalMeals, maxHeight = 'max-h-[70vh]', tintedRows = false,
}: Props) {
  const isMobile = useIsMobile();
  const [manualView, setManualView] = useState<'days' | 'grid' | null>(null);
  const view = manualView ?? (isMobile ? 'days' : 'grid');
  const [focusId, setFocusId] = useState<string | null>(null);
  const [hoveredColumn, setHoveredColumn] = useState<number | null>(null);

  // Scope: one month (default) or everything.
  const [showAll, setShowAll] = useState(false);
  const [monthIndex, setMonthIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const dayPresentation = useMemo(() => new Map(days.map((day) => [day, {
    key: format(day, 'yyyy-MM-dd'),
    month: format(day, 'yyyy-MM'),
    weekday: format(day, 'EEE'),
    dayNumber: format(day, 'd'),
    weekdayLong: format(day, 'EEEE'),
    label: dayLabel(day),
  }] as const)), [days]);
  const monthOptions = useMemo(
    () => Array.from(new Set(days.map((day) => dayPresentation.get(day)!.month))),
    [dayPresentation, days],
  );
  const selectedMonth = monthOptions[monthIndex] ?? monthOptions[0];

  useEffect(() => {
    setMonthIndex(0);
    setVisibleCount(PAGE_SIZE);
  }, [days]);

  useEffect(() => setVisibleCount(PAGE_SIZE), [showAll]);

  const scopeDays = useMemo(
    () => (showAll || !selectedMonth ? days : days.filter((day) => dayPresentation.get(day)?.month === selectedMonth)),
    [days, dayPresentation, showAll, selectedMonth],
  );
  const visibleDays = showAll ? scopeDays.slice(0, visibleCount) : scopeDays;
  const hasMore = showAll && visibleCount < scopeDays.length;
  const remaining = scopeDays.length - visibleCount;

  const lookup = useMemo(() => {
    const map = new Map<string, MealLogTableEntry>();
    mealLogs.forEach((log) => map.set(cellKey(log.date, log.memberId), log));
    return map;
  }, [mealLogs]);

  const shownMembers = useMemo(
    () => (focusId ? members.filter((m) => m.id === focusId) : members),
    [focusId, members],
  );
  const countFor = (day: Date, memberId: string) =>
    lookup.get(cellKey(dayPresentation.get(day)?.key ?? '', memberId))?.count ?? 0;

  const { dayTotals, memberTotals, scopeTotal } = useMemo(() => {
    const dayTotals = new Map<string, number>();
    const memberTotals = new Map<string, number>(shownMembers.map((member) => [member.id, 0]));
    let scopeTotal = 0;
    for (const day of scopeDays) {
      const key = dayPresentation.get(day)?.key ?? '';
      let total = 0;
      for (const member of shownMembers) {
        const count = lookup.get(cellKey(key, member.id))?.count ?? 0;
        total += count;
        memberTotals.set(member.id, (memberTotals.get(member.id) ?? 0) + count);
      }
      dayTotals.set(key, total);
      scopeTotal += total;
    }
    return { dayTotals, memberTotals, scopeTotal };
  }, [scopeDays, shownMembers, lookup, dayPresentation]);
  const dayTotal = (day: Date) => dayTotals.get(dayPresentation.get(day)?.key ?? '') ?? 0;
  const memberTotal = (id: string) => memberTotals.get(id) ?? 0;
  const grandTotal = showAll && !focusId && totalMeals !== undefined ? totalMeals : scopeTotal;

  useEffect(() => {
    const root = scrollRef.current;
    const target = sentinelRef.current;
    if (!root || !target || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((count) => Math.min(count + PAGE_SIZE, scopeDays.length));
        }
      },
      { root, rootMargin: '0px 0px 200px 0px' },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, view, visibleCount, scopeDays.length]);

  const monthLabel = selectedMonth
    ? format(new Date(`${selectedMonth}-01T00:00:00`), 'MMMM yyyy')
    : 'Meal logs';
  const scopeLabel = showAll ? 'All recorded months' : monthLabel;
  const focusLabel = focusId ? members.find((m) => m.id === focusId)?.name.split(' ')[0] : null;

  const loadMore = showAll ? (
    <div ref={sentinelRef} className="flex justify-center px-4 py-4">
      {hasMore && (
        <button
          type="button"
          onClick={() => setVisibleCount((count) => Math.min(count + PAGE_SIZE, scopeDays.length))}
          className="inline-flex items-center gap-2 rounded-full border bg-background px-4 py-1.5 text-xs font-semibold text-muted-foreground shadow-sm transition-colors hover:text-foreground"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
          Load {Math.min(PAGE_SIZE, remaining)} more days
        </button>
      )}
    </div>
  ) : null;

  const chevron =
    'rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30';

  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-sm" aria-label="Meal log records">
      {/* ── Toolbar ─────────────────────────────────────────────── */}
      <div className="space-y-3 border-b bg-muted/20 p-3 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <div className={cn('flex items-center', showAll && 'opacity-40')}>
              <button type="button" aria-label="Older month" disabled={showAll || monthIndex >= monthOptions.length - 1}
                onClick={() => setMonthIndex((i) => Math.min(i + 1, monthOptions.length - 1))} className={chevron}>
                <ChevronLeft className="h-4 w-4" />
              </button>
              <h3 className="flex min-w-[8rem] items-center justify-center gap-2 text-center font-heading text-base font-semibold sm:min-w-[10rem] sm:text-lg">
                <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
                <span className="truncate">{showAll ? 'All months' : monthLabel}</span>
              </h3>
              <button type="button" aria-label="Newer month" disabled={showAll || monthIndex <= 0}
                onClick={() => setMonthIndex((i) => Math.max(i - 1, 0))} className={chevron}>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            {monthOptions.length > 1 ? (
              <Button
                type="button"
                size="sm"
                variant={showAll ? 'default' : 'outline'}
                aria-pressed={showAll}
                className="h-8 shrink-0 rounded-full px-3 text-xs"
                onClick={() => setShowAll((value) => !value)}
              >
                View all
              </Button>
            ) : null}
          </div>

          <div className="relative flex shrink-0 rounded-xl border bg-background p-0.5" role="group" aria-label="Meal log layout">
            <span
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute left-0.5 top-0.5 h-8 w-16 rounded-lg bg-primary/15 ring-1 ring-primary/20 transition-transform duration-200 ease-out motion-reduce:transition-none',
                view === 'grid' ? 'translate-x-16' : 'translate-x-0',
              )}
            />
            {([
              ['days', Rows3, 'Days'],
              ['grid', LayoutGrid, 'Grid'],
            ] as const).map(([value, Icon, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={view === value}
                aria-label={label}
                onClick={() => setManualView(value)}
                className={cn(
                  'relative z-10 flex h-8 w-16 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors',
                  view === value ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Member focus chips */}
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]" role="group" aria-label="Filter by member">
          <button
            type="button"
            aria-pressed={!focusId}
            onClick={() => setFocusId(null)}
            className={cn(
              'shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
              !focusId ? 'border-primary bg-primary text-primary-foreground shadow-sm' : 'bg-background text-muted-foreground hover:text-foreground',
            )}
          >
            Everyone
          </button>
          {members.map((member) => (
            <button
              key={member.id}
              type="button"
              aria-pressed={focusId === member.id}
              onClick={() => setFocusId(focusId === member.id ? null : member.id)}
              className={cn(
                'flex shrink-0 items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-3 text-xs font-semibold transition-colors',
                focusId === member.id
                  ? 'border-primary bg-primary/10 text-primary shadow-sm'
                  : 'bg-background text-muted-foreground hover:text-foreground',
              )}
            >
              <Avatar className="h-5 w-5 text-[9px]">
                <AvatarFallback>{initials(member)}</AvatarFallback>
              </Avatar>
              {member.name.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* ── Days view ──────────────────────────────────────────── */}
      {view === 'days' && (
        <div ref={scrollRef} className={cn(maxHeight, 'overflow-y-auto overscroll-auto')}>
          <ul className="divide-y">
            {visibleDays.map((day) => {
              const presentation = dayPresentation.get(day)!;
              const total = dayTotal(day);
              const eating = shownMembers.filter((member) => countFor(day, member.id) > 0);
              const absent = shownMembers.length - eating.length;
              const today = isToday(day);
              const Wrapper = onDayClick ? 'button' : 'div';
              return (
                <li key={day.toISOString()}>
                  <Wrapper
                    {...(onDayClick ? { type: 'button' as const, onClick: () => onDayClick(day) } : {})}
                    className={cn(
                      'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors',
                      onDayClick && 'hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
                      today && 'bg-primary/[0.04]',
                    )}
                  >
                    <div className={cn(
                      'flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-xl border',
                      today ? 'border-primary bg-primary text-primary-foreground shadow-sm' : 'bg-background',
                    )}>
                      <span className="text-xs font-medium leading-none opacity-80">{presentation.weekday}</span>
                      <span className="mt-0.5 font-heading text-lg font-semibold leading-none">{presentation.dayNumber}</span>
                    </div>

                    <div className="min-w-0 flex-1">
                      {showAll ? <p className="mb-1 text-xs text-muted-foreground">{presentation.label}</p> : null}
                      {total === 0 ? (
                        <p className="pt-2.5 text-sm text-muted-foreground">
                          {onDayClick ? 'Nothing logged. Tap to add meals.' : 'Nothing logged'}
                        </p>
                      ) : (
                        <>
                          <div className="flex flex-wrap gap-1.5">
                            {eating.map((member) => {
                              const log = lookup.get(cellKey(presentation.key, member.id));
                              const count = log?.count ?? 0;
                              return (
                                <span key={member.id} className="inline-flex items-center gap-1.5 rounded-full border bg-background py-0.5 pl-0.5 pr-2.5 text-xs shadow-sm">
                                  <Avatar className="h-5 w-5 text-[9px]">
                                    <AvatarFallback>{initials(member)}</AvatarFallback>
                                  </Avatar>
                                  <span className="max-w-[5.5rem] truncate font-medium">{member.name.split(' ')[0]}</span>
                                  <span className={cn('rounded-full px-1.5 font-semibold tabular-nums', mealHeatClass(count))}>
                                    {log && renderLog ? renderLog(log) : fmt(count)}
                                  </span>
                                </span>
                              );
                            })}
                          </div>
                          {absent > 0 && !focusId ? (
                            <p className="mt-1.5 text-xs text-muted-foreground">{absent} not eating</p>
                          ) : null}
                        </>
                      )}
                    </div>

                    <div className="shrink-0 pt-1 text-right">
                      <p className={cn(
                        'flex items-center justify-end gap-1 font-heading text-lg font-semibold tabular-nums',
                        total === 0 && 'text-muted-foreground/40',
                      )}>
                        {total > 0 ? <Utensils className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> : null}
                        {total > 0 ? fmt(total) : '–'}
                      </p>
                    </div>
                  </Wrapper>
                </li>
              );
            })}
          </ul>
          {loadMore}
          <div className="sticky bottom-0 flex items-center justify-between border-t bg-card px-4 py-2.5 text-sm">
            <span className="font-medium text-muted-foreground">
              Total · <span className="text-foreground">{scopeLabel}</span>
              {focusLabel ? <span className="text-foreground"> · {focusLabel}</span> : null}
            </span>
            <span className="font-heading font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">{fmt(grandTotal)}</span>
          </div>
        </div>
      )}

      {/* ── Grid (heatmap) view ────────────────────────────────── */}
      {view === 'grid' && (
        <div
          ref={scrollRef}
          className={cn(maxHeight, 'overflow-auto overscroll-auto [scrollbar-gutter:stable]')}
          onMouseLeave={() => setHoveredColumn(null)}
        >
          <table className="w-full min-w-max border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                <th className="sticky left-0 top-0 z-30 border-b border-r bg-muted px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Date</th>
                {shownMembers.map((member, memberIndex) => (
                  <th
                    key={member.id}
                    className={cn(
                      'sticky top-0 z-20 min-w-[76px] border-b px-2 py-2 text-center transition-colors',
                      hoveredColumn === memberIndex ? 'bg-emerald-500/15' : 'bg-muted',
                    )}
                    onMouseEnter={() => setHoveredColumn(memberIndex)}
                  >
                    <div className="flex flex-col items-center gap-1">
                      <Avatar className="h-6 w-6 text-xs">
                        <AvatarFallback>{initials(member)}</AvatarFallback>
                      </Avatar>
                      <span className="w-16 truncate text-xs font-semibold text-foreground">{member.name.split(' ')[0]}</span>
                    </div>
                  </th>
                ))}
                <th className="sticky right-0 top-0 z-30 min-w-[64px] border-b border-l bg-muted px-3 py-3 text-right text-xs font-semibold text-muted-foreground">Total</th>
              </tr>
            </thead>
            <tbody>
              {visibleDays.map((day, index) => {
                const presentation = dayPresentation.get(day)!;
                const dk = presentation.key;
                const total = dayTotal(day);
                return (
                  <tr
                    key={dk}
                    onClick={() => onDayClick?.(day)}
                    className={cn('group', onDayClick && 'cursor-pointer', tintedRows && index % 2 === 1 && 'bg-muted/20')}
                  >
                    <td className={cn(
                      'sticky left-0 z-10 whitespace-nowrap border-b border-r bg-card px-4 py-2.5 group-hover:bg-muted',
                      isToday(day) && 'border-l-2 border-l-primary',
                    )}>
                      <span className={cn('block font-medium leading-tight', isToday(day) && 'text-primary')}>{presentation.label}</span>
                      <span className="block text-xs text-muted-foreground">{presentation.weekdayLong}</span>
                    </td>
                    {shownMembers.map((member, memberIndex) => {
                      const log = lookup.get(cellKey(dk, member.id));
                      const count = log?.count ?? 0;
                      return (
                        <td
                          key={member.id}
                          className={cn(
                            'border-b p-1 text-center transition-colors group-hover:bg-muted/50',
                            hoveredColumn === memberIndex && 'bg-emerald-500/10 dark:bg-emerald-400/10',
                          )}
                          onMouseEnter={() => setHoveredColumn(memberIndex)}
                        >
                          <span className={cn(
                            'mx-auto flex h-9 min-w-[3rem] items-center justify-center rounded-lg font-heading text-sm font-semibold tabular-nums',
                            mealHeatClass(count),
                          )}>
                            {count > 0 ? (log && renderLog ? renderLog(log) : fmt(count)) : '·'}
                          </span>
                        </td>
                      );
                    })}
                    <td className="sticky right-0 z-10 border-b border-l bg-card px-3 py-2.5 text-right font-heading font-semibold tabular-nums text-emerald-700 group-hover:bg-muted dark:text-emerald-400">
                      {total > 0 ? fmt(total) : '–'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td className="sticky bottom-0 left-0 z-30 border-r border-t-2 bg-muted px-4 py-3 font-semibold">Total</td>
                {shownMembers.map((member) => (
                  <td key={member.id} className="sticky bottom-0 z-20 border-t-2 bg-muted px-2 py-3 text-center font-heading font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {fmt(memberTotal(member.id))}
                  </td>
                ))}
                <td className="sticky bottom-0 right-0 z-30 border-l border-t-2 bg-muted px-3 py-3 text-right font-heading font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {fmt(grandTotal)}
                </td>
              </tr>
            </tfoot>
          </table>
          {loadMore}
        </div>
      )}

      {days.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
          <CalendarDays className="h-8 w-8 text-muted-foreground/40" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">No days to show yet.</p>
        </div>
      ) : null}
    </section>
  );
}
