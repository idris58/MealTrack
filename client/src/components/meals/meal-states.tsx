/** Loading skeletons, designed empty states and calm offline/error banners. */

import { AlertCircle, CalendarPlus, History, Play, Plus, SearchX, Users, Utensils, WifiOff } from 'lucide-react';
import { Link } from 'wouter';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export function MealsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading meal logs">
      <div className="grid grid-cols-2 gap-3">
        {[0, 1].map((index) => (
          <div key={index} className="flex items-center gap-4 rounded-xl border bg-card p-5">
            <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-24" /><Skeleton className="h-8 w-20" />
            </div>
          </div>
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border bg-card">
        <div className="space-y-3 border-b bg-muted/20 p-4">
          <Skeleton className="h-10 w-full max-w-sm rounded-xl" />
          <div className="flex gap-2"><Skeleton className="h-6 w-20 rounded-full" /><Skeleton className="h-6 w-20 rounded-full" /><Skeleton className="h-6 w-20 rounded-full" /></div>
        </div>
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex items-center gap-4 border-b px-4 py-4 last:border-0">
            <Skeleton className="h-12 w-11 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2"><Skeleton className="h-3.5 w-40" /><Skeleton className="h-3 w-28" /></div>
            <Skeleton className="h-6 w-12" />
          </div>
        ))}
      </div>
    </div>
  );
}

type EmptyProps = {
  icon: typeof Utensils;
  title: string;
  description: string;
  action?: { label: string; href?: string; onClick?: () => void };
};

function EmptyShell({ icon: Icon, title, description, action }: EmptyProps) {
  return (
    <div className="relative flex min-h-[340px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed bg-card/60 px-6 py-14 text-center">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-primary/[0.07] to-transparent" />
      <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 ring-8 ring-primary/5">
        <Icon className="h-8 w-8 text-primary" aria-hidden="true" />
      </div>
      <h3 className="relative font-heading text-xl font-semibold tracking-tight">{title}</h3>
      <p className="relative mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
      {action ? (
        action.href ? (
          <Link href={action.href}>
            <Button className="relative mt-6 gap-2 shadow-lg shadow-primary/20">
              <Plus className="h-4 w-4" />{action.label}
            </Button>
          </Link>
        ) : (
          <Button className="relative mt-6 gap-2 shadow-lg shadow-primary/20" onClick={action.onClick}>
            <Utensils className="h-4 w-4" />{action.label}
          </Button>
        )
      ) : null}
    </div>
  );
}

export function NoCycleState({ isMember }: { isMember: boolean }) {
  return isMember ? (
    <EmptyShell
      icon={Utensils}
      title="Meal logs will appear here"
      description="There is no active meal cycle right now. Ask your manager or coordinator to start one, and your meal records will appear here."
    />
  ) : (
    <EmptyShell
      icon={Play}
      title="No active cycle"
      description="Start an active cycle before logging meals for your mess."
      action={{ label: 'Start New Cycle', href: '/app/settings#cycle-operations' }}
    />
  );
}

export function NoMembersState({ isMember }: { isMember: boolean }) {
  return (
    <EmptyShell
      icon={Users}
      title="No members to log meals"
      description={isMember
        ? 'Ask your manager to add members to the mess roster first.'
        : 'Add mess members before you can start logging their daily meals.'}
      action={isMember ? undefined : { label: 'Add Members First', href: '/app/members' }}
    />
  );
}

export function NoLogsState({ canLog, onLog }: { canLog: boolean; onLog: () => void }) {
  return (
    <EmptyShell
      icon={Utensils}
      title="No meals logged yet"
      description="Keep track of daily meal counts for each member. The app calculates the current meal rate automatically."
      action={canLog ? { label: 'Log First Daily Meal', onClick: onLog } : undefined}
    />
  );
}

export function NoResultsState({ onClear }: { onClear: () => void }) {
  return (
    <EmptyShell
      icon={SearchX}
      title="No matching meal logs"
      description="Try a different month or clear the member filter to see more records."
      action={{ label: 'Clear filters', onClick: onClear }}
    />
  );
}

export function CycleHistoryHint() {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-dashed bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
      <History className="h-4 w-4 shrink-0" />
      <span>Closed cycles remain available in history.</span>
      <Link href="/app/history" className="ml-auto font-medium text-primary hover:underline">Open history</Link>
    </div>
  );
}

export function MealsNotice({
  message, onRetry, offline = false, className,
}: {
  message: string;
  onRetry?: () => void;
  offline?: boolean;
  className?: string;
}) {
  const Icon = offline ? WifiOff : AlertCircle;
  return (
    <div
      role="status"
      className={cn(
        'flex flex-wrap items-center gap-3 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm',
        className,
      )}
    >
      <Icon className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
      <span className="min-w-0 flex-1 text-foreground/90">{message}</span>
      {onRetry ? (
        <Button type="button" variant="outline" size="sm" className="h-7 shrink-0" onClick={onRetry}>
          <CalendarPlus className="h-3.5 w-3.5" />Retry
        </Button>
      ) : null}
    </div>
  );
}
