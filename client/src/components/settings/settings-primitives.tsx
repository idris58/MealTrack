/** Shared visual primitives for Settings and shared cycle surfaces. */

import type { ReactNode } from 'react';
import { CheckCircle2, Info, Loader2, TriangleAlert, type LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export function SettingsCard({
  icon: Icon,
  overline,
  title,
  description,
  action,
  children,
  tone = 'primary',
  className,
  headingId,
}: {
  icon: LucideIcon;
  overline: string;
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
  tone?: 'primary' | 'amber' | 'rose' | 'sky' | 'violet';
  className?: string;
  headingId?: string;
}) {
  const toneClass = {
    primary: 'bg-primary/10 text-primary ring-primary/15',
    amber: 'bg-amber-500/10 text-amber-600 ring-amber-500/20 dark:text-amber-400',
    rose: 'bg-rose-500/10 text-rose-600 ring-rose-500/20 dark:text-rose-400',
    sky: 'bg-sky-500/10 text-sky-600 ring-sky-500/20 dark:text-sky-400',
    violet: 'bg-violet-500/10 text-violet-600 ring-violet-500/20 dark:text-violet-400',
  }[tone];

  return (
    <Card className={cn('overflow-hidden rounded-2xl border shadow-sm transition-shadow hover:shadow-md', className)}>
      <div className="flex items-start justify-between gap-4 border-b bg-gradient-to-br from-primary/[0.06] via-card to-card p-5 sm:p-6">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1', toneClass)}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{overline}</p>
            <h3 id={headingId} className="mt-0.5 font-heading text-lg font-semibold leading-tight tracking-tight">{title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
          </div>
        </div>
        {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
      </div>
      <CardContent className="p-5 sm:p-6">{children}</CardContent>
    </Card>
  );
}

export function SettingRow({
  label,
  description,
  control,
  className,
}: {
  label: ReactNode;
  description?: ReactNode;
  control: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6', className)}>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">{label}</p>
        {description ? <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">{control}</div>
    </div>
  );
}

export function StatusPill({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'positive' | 'warning' | 'negative';
}) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold',
      tone === 'neutral' && 'border-border bg-muted text-muted-foreground',
      tone === 'positive' && 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
      tone === 'warning' && 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400',
      tone === 'negative' && 'border-destructive/25 bg-destructive/10 text-destructive',
    )}>
      {children}
    </span>
  );
}

export function InlineNotice({
  children,
  tone = 'info',
  onRetry,
  role = 'status',
}: {
  children: ReactNode;
  tone?: 'info' | 'success' | 'warning' | 'danger';
  onRetry?: () => void;
  role?: 'status' | 'alert';
}) {
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'danger' || tone === 'warning' ? TriangleAlert : Info;
  return (
    <div
      role={role}
      className={cn(
        'flex flex-wrap items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm',
        tone === 'info' && 'border-primary/20 bg-primary/[0.06] text-foreground',
        tone === 'success' && 'border-emerald-500/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300',
        tone === 'warning' && 'border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-300',
        tone === 'danger' && 'border-destructive/30 bg-destructive/10 text-destructive',
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 leading-relaxed">{children}</span>
      {onRetry ? (
        <Button type="button" variant="outline" size="sm" className="h-7 shrink-0" onClick={onRetry}>Retry</Button>
      ) : null}
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading settings">
      {[0, 1, 2].map((index) => (
        <div key={index} className="rounded-2xl border bg-card p-5 sm:p-6">
          <div className="flex items-start gap-4">
            <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2"><Skeleton className="h-3 w-24" /><Skeleton className="h-5 w-48" /><Skeleton className="h-3 w-64 max-w-full" /></div>
          </div>
          <div className="mt-5 space-y-3">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  destructive,
  busy,
  onConfirm,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  children?: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button
            type="button"
            className={cn(destructive && 'bg-destructive text-destructive-foreground hover:bg-destructive/90')}
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
