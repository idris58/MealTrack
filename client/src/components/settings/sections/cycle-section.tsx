/** Cycle operations — shared lifecycle logic, trimmed to a focused Settings card. */

import { format } from 'date-fns';
import { Link } from 'wouter';
import {
  AlertTriangle, Archive, Clock3, Play, RefreshCcw, Users,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { CloseCycleDialog, StartCycleDialog } from '@/components/cycles/cycle-dialogs';
import { CycleRenameControl } from '@/components/cycles/cycle-rename-control';
import { useCycleOperations } from '@/components/cycles/use-cycle-operations';
import { InlineNotice, SettingsCard, StatusPill } from '../settings-primitives';
import type { SettingsAccess } from '../settings-access';

export function CycleSection({ access, headingId }: { access: SettingsAccess; headingId?: string }) {
  const ops = useCycleOperations();
  const { activeCycle, pendingCycle, members, isOnline } = ops;

  if (!access.manageCycles) return null;

  const closeHint = pendingCycle
    ? 'Finish the pending settlement before closing this cycle.'
    : !isOnline
      ? 'Reconnect to close the current cycle.'
      : null;

  return (
    <SettingsCard
      icon={RefreshCcw}
      overline="Mess"
      title="Cycle operations"
      description="Run, rename and close the active meal cycle."
      headingId={headingId}
      action={activeCycle ? <StatusPill tone="positive">Active</StatusPill> : <StatusPill>None active</StatusPill>}
    >
      {activeCycle ? (
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/[0.06] via-card to-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/15 px-4 py-2.5">
              <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                Active cycle
              </span>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock3 className="h-3.5 w-3.5" />
                Day {ops.cycleDay}
              </span>
            </div>

            <div className="space-y-3 px-4 py-3.5">
              <CycleRenameControl ops={ops} titleClassName="text-base" />

              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 rounded-full border bg-background/70 px-2.5 py-1">
                  <Clock3 className="h-3 w-3" />
                  Started {ops.startedAt ? format(ops.startedAt, 'd MMM yyyy') : '—'}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border bg-background/70 px-2.5 py-1">
                  <Users className="h-3 w-3" />
                  {members.length} member{members.length === 1 ? '' : 's'}
                </span>
              </div>

              {pendingCycle ? (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/[0.07] px-3 py-2 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    <strong className="font-semibold">{pendingCycle.name}</strong> is pending settlement.{' '}
                    <Link href="/app/history" className="font-semibold underline underline-offset-2">Finalize in History</Link>{' '}
                    before closing this cycle.
                  </span>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
              <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                Closing archives this cycle and keeps every record available in History.
              </p>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="inline-flex">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        disabled={Boolean(pendingCycle) || !isOnline}
                        onClick={ops.openCloseDialog}
                      >
                        <Archive className="h-4 w-4" />
                        Close cycle
                      </Button>
                    </span>
                  </TooltipTrigger>
                  {closeHint ? <TooltipContent>{closeHint}</TooltipContent> : null}
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>

          {!isOnline ? (
            <InlineNotice tone="warning">Closing a cycle needs a connection. Reconnect before continuing.</InlineNotice>
          ) : null}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed p-6 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
            <Play className="h-6 w-6 text-primary" />
          </div>
          <h4 className="font-heading font-semibold">No active cycle</h4>
          <p className="mt-1 text-sm text-muted-foreground">
            {pendingCycle ? 'A cycle is in pending settlement. Start a new one when ready.' : 'Start a new cycle to begin tracking meals, expenses and deposits.'}
          </p>
          {pendingCycle ? (
            <div className="mx-auto mt-3 flex max-w-md items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-left text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>Settle pending balances in <Link href="/app/history" className="font-semibold underline">History</Link> first for clean accounts.</span>
            </div>
          ) : null}
          <Button type="button" className="mt-4 gap-2" onClick={ops.openStartDialog}>
            <Play className="h-4 w-4" />
            Start new cycle
          </Button>
        </div>
      )}

      <StartCycleDialog ops={ops} />
      <CloseCycleDialog ops={ops} />
    </SettingsCard>
  );
}
