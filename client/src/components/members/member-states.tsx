/**
 * Loading, empty and offline/error states for the Members roster.
 */

import { AlertCircle, Plus, SearchX, Users, WifiOff } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export function MembersSkeleton({ compact }: { compact: boolean }) {
  if (compact) {
    return (
      <div className="overflow-hidden rounded-2xl border bg-card" aria-busy="true" aria-label="Loading members">
        <div className="flex h-12 items-center gap-4 border-b bg-muted/40 px-4">
          <Skeleton className="h-3 w-24" /><Skeleton className="ml-auto h-3 w-16" />
          <Skeleton className="h-3 w-14" /><Skeleton className="h-3 w-20" /><Skeleton className="h-3 w-12" />
        </div>
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex h-16 items-center gap-4 border-b px-4 last:border-0">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
              <Skeleton className="h-3.5 w-32 max-w-full" />
            </div>
            <Skeleton className="h-3.5 w-16" /><Skeleton className="h-3.5 w-10" />
            <Skeleton className="h-3.5 w-16" /><Skeleton className="h-3.5 w-16" /><Skeleton className="h-8 w-8 rounded-md" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading members">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="overflow-hidden rounded-2xl border bg-card p-4 shadow-sm">
          <div className="flex items-center gap-3 border-b pb-4">
            <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-3 w-20" /></div>
            <Skeleton className="h-8 w-8 rounded-md" />
          </div>
          <div className="space-y-2 py-4">
            <Skeleton className="h-3 w-20" /><Skeleton className="h-8 w-32" />
          </div>
          <div className="grid grid-cols-2 gap-3 rounded-xl border bg-muted/20 p-3">
            {Array.from({ length: 4 }, (_, cell) => <Skeleton key={cell} className="h-6 w-full" />)}
          </div>
          <Skeleton className="mt-4 h-9 w-full rounded-lg" />
        </div>
      ))}
    </div>
  );
}

export function MembersEmptyState({ onAdd, canAdd }: { onAdd: () => void; canAdd: boolean }) {
  return (
    <div className="relative flex min-h-[360px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed bg-card/60 px-6 py-14 text-center">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-primary/[0.07] to-transparent" />
      <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 ring-8 ring-primary/5">
        <Users className="h-8 w-8 text-primary" aria-hidden="true" />
      </div>
      <h3 className="relative font-heading text-xl font-semibold tracking-tight">No members in this mess yet</h3>
      <p className="relative mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
        Add people to your mess roster anytime. Meal and deposit tracking will be available when a cycle is active.
      </p>
      {canAdd ? (
        <Button type="button" className="relative mt-6 gap-2 shadow-lg shadow-primary/20" onClick={onAdd}>
          <Plus className="h-4 w-4" />Add Your First Member
        </Button>
      ) : null}
    </div>
  );
}

export function NoResultsState({ onClear }: { onClear: () => void }) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed bg-card/60 px-6 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <SearchX className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="font-heading text-base font-semibold">No matching members</h3>
      <p className="mt-1 max-w-xs text-sm text-muted-foreground">Try another name or reset your filters to see everyone.</p>
      <Button type="button" variant="outline" size="sm" className="mt-5" onClick={onClear}>Clear filters</Button>
    </div>
  );
}

export function MembersNotice({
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
        'flex flex-wrap items-center gap-3 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning-foreground dark:text-warning',
        className,
      )}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 text-foreground/90">{message}</span>
      {onRetry ? (
        <Button type="button" variant="outline" size="sm" className="h-7 shrink-0" onClick={onRetry}>Retry</Button>
      ) : null}
    </div>
  );
}
