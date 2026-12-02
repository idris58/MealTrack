/** Dashboard cycle command bar — same lifecycle flows as Settings, one click away. */

import { format } from 'date-fns';
import { Link } from 'wouter';
import { AlertTriangle, Archive, ArrowRight, Pencil, Play, RefreshCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { CloseCycleDialog, StartCycleDialog } from './cycle-dialogs';
import { CycleRenameControl } from './cycle-rename-control';
import { useCycleOperations } from './use-cycle-operations';

export function CycleStatusStrip() {
  const ops = useCycleOperations();
  const { activeCycle, pendingCycle, members } = ops;
  const closeDisabled = Boolean(pendingCycle) || !ops.isOnline;
  const closeHint = pendingCycle
    ? 'Finish the pending settlement before closing this cycle.'
    : !ops.isOnline
      ? 'Reconnect to close the current cycle.'
      : null;

  return (
    <>
      <section
        aria-label="Meal cycle"
        className="relative isolate overflow-hidden rounded-2xl border bg-gradient-to-r from-primary/[0.055] via-card to-card shadow-sm"
      >
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-52 w-52 rounded-full bg-primary/[0.07] blur-3xl" />

        <div className="relative flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          {activeCycle ? (
            <div className="flex min-w-0 items-start gap-3.5">
              <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/20 dark:text-emerald-400">
                <RefreshCcw className="h-5 w-5" />
                <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                </span>
              </span>

              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Meal cycle</p>
                <CycleRenameControl ops={ops} titleId="cycle-strip-title" titleClassName="text-base sm:text-lg" showEditButton={false} />
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  <span>Day {ops.cycleDay}</span>
                  <span aria-hidden="true">·</span>
                  <span>Started {ops.startedAt ? format(ops.startedAt, 'd MMM yyyy') : '—'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{members.length} member{members.length === 1 ? '' : 's'}</span>
                </p>
              </div>
            </div>
          ) : (
            <div className="flex min-w-0 items-start gap-3.5">
              <span className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1',
                pendingCycle
                  ? 'bg-amber-500/10 text-amber-600 ring-amber-500/20 dark:text-amber-400'
                  : 'bg-primary/10 text-primary ring-primary/15',
              )}>
                {pendingCycle ? <AlertTriangle className="h-5 w-5" /> : <Play className="h-5 w-5" />}
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Meal cycle</p>
                <h2 id="cycle-strip-title" className="font-heading text-base font-semibold tracking-tight sm:text-lg">No active cycle</h2>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
                  {pendingCycle
                    ? <><strong className="text-foreground">{pendingCycle.name}</strong> is waiting to be settled. Start the next cycle when you are ready.</>
                    : 'Start a cycle to track meals, expenses and member balances.'}
                </p>
              </div>
            </div>
          )}

          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
            {activeCycle ? (
              <>
                {!ops.isRenaming ? (
                  <Button type="button" variant="ghost" size="sm" className="gap-1.5" onClick={ops.startRename}>
                    <Pencil className="h-3.5 w-3.5" />
                    Rename
                  </Button>
                ) : null}
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="inline-flex">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="gap-1.5 border-amber-500/30 text-amber-700 hover:bg-amber-500/10 hover:text-amber-800 disabled:opacity-60 dark:text-amber-400 dark:hover:text-amber-300"
                          disabled={closeDisabled}
                          onClick={ops.openCloseDialog}
                        >
                          <Archive className="h-3.5 w-3.5" />
                          Close cycle
                        </Button>
                      </span>
                    </TooltipTrigger>
                    {closeHint ? <TooltipContent>{closeHint}</TooltipContent> : null}
                  </Tooltip>
                </TooltipProvider>
              </>
            ) : (
              <>
                {pendingCycle ? (
                  <Button type="button" variant="ghost" size="sm" className="gap-1.5" asChild>
                    <Link href="/app/history">Finalize in History<ArrowRight className="h-3.5 w-3.5" /></Link>
                  </Button>
                ) : null}
                <Button type="button" size="sm" className="gap-1.5" onClick={ops.openStartDialog}>
                  <Play className="h-3.5 w-3.5" />
                  Start new cycle
                </Button>
              </>
            )}
          </div>
        </div>

        {activeCycle && pendingCycle ? (
          <div className="relative flex flex-wrap items-center gap-2 border-t border-amber-500/20 bg-amber-500/[0.07] px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300 sm:px-5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span className="min-w-0 flex-1">
              <strong className="font-semibold">{pendingCycle.name}</strong> awaits settlement. Closing is paused until it is finalized.
            </span>
            <Link href="/app/history" className="inline-flex shrink-0 items-center gap-1 font-semibold underline underline-offset-2">
              Finalize<ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        ) : null}
      </section>

      <StartCycleDialog ops={ops} />
      <CloseCycleDialog ops={ops} />
    </>
  );
}
