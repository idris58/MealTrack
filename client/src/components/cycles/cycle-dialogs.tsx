/** Shared cycle dialogs so Settings and the dashboard run identical flows. */

import { format } from 'date-fns';
import {
  AlertTriangle, Archive, CalendarDays, Loader2, Play, Wallet, WifiOff,
} from 'lucide-react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { formatCurrency, formatMealCount } from '@/lib/display-format';
import { cn } from '@/lib/utils';
import { InlineNotice, StatusPill } from '@/components/settings/settings-primitives';
import type { CycleOperations } from './use-cycle-operations';

export function CloseCycleDialog({ ops }: { ops: CycleOperations }) {
  const { activeCycle, members, stats } = ops;

  return (
    <Dialog open={ops.closeDialogOpen} onOpenChange={ops.handleCloseOpenChange}>
      <DialogContent size="sm">
        {ops.closeStep === 1 ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Archive className="h-5 w-5 text-amber-500" />
                Close current cycle
              </DialogTitle>
              <DialogDescription>Review the summary before closing.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="rounded-xl border bg-muted/30 p-4">
                <p className="font-semibold">{activeCycle?.name}</p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {[
                    { label: 'Members', value: String(members.length) },
                    { label: 'Total meals', value: formatMealCount(stats.totalMealsConsumed) },
                    { label: 'Total expenses', value: formatCurrency(stats.totalMealExpenses + stats.totalUtilityExpenses) },
                    { label: 'Remaining cash', value: formatCurrency(stats.remainingCash) },
                  ].map(({ label, value }) => (
                    <div key={label} className="rounded-lg border bg-card p-2.5">
                      <p className="text-xs text-muted-foreground">{label}</p>
                      <p className="font-heading text-lg font-semibold tabular-nums">{value}</p>
                    </div>
                  ))}
                </div>
              </div>
              <InlineNotice tone="warning">
                Closing moves this cycle to Pending Settlement in History. No new cycle starts automatically.
              </InlineNotice>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => ops.handleCloseOpenChange(false)}>Cancel</Button>
              <Button variant="outline" onClick={() => ops.setCloseStep(2)}>Continue</Button>
            </div>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                <AlertTriangle className="h-5 w-5" />
                Confirm close cycle
              </DialogTitle>
              <DialogDescription>This cannot be undone. The cycle enters pending settlement.</DialogDescription>
            </DialogHeader>
            <p className="py-2 text-sm text-muted-foreground">
              Close <strong>{activeCycle?.name}</strong>? No new cycle will start automatically.
            </p>
            {ops.closeError ? <InlineNotice tone="danger" role="alert">{ops.closeError}</InlineNotice> : null}
            {!ops.isOnline ? <InlineNotice tone="warning">Reconnect before closing.</InlineNotice> : null}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => ops.setCloseStep(1)} disabled={ops.isClosing}>Back</Button>
              <Button
                variant="destructive"
                className="gap-2"
                onClick={() => void ops.handleCloseConfirm()}
                disabled={ops.isClosing || !ops.isOnline}
              >
                {ops.isClosing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}
                {ops.isClosing ? 'Closing…' : 'Yes, close cycle'}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function StartCycleDialog({ ops }: { ops: CycleOperations }) {
  return (
    <Dialog open={ops.startDialogOpen} onOpenChange={ops.handleStartOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Play className="h-5 w-5 text-emerald-500" />
            Start new cycle
          </DialogTitle>
          <DialogDescription>Name the cycle and choose its start date.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <label htmlFor="cycle-start-name" className="text-sm font-medium">Cycle name</label>
            <Input
              id="cycle-start-name"
              value={ops.cycleName}
              onChange={(event) => {
                ops.setCycleName(event.target.value);
                ops.setStartError(null);
              }}
              placeholder="e.g. Meal_Sep-26"
              autoFocus
              onKeyDown={(event) => {
                if (event.key === 'Enter') void ops.handleStart();
              }}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Start date</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start text-left font-normal">
                  <CalendarDays className="mr-2 h-4 w-4" />
                  {format(ops.startDate, 'PPP')}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto rounded-xl p-0 shadow-xl" align="start">
                <Calendar
                  mode="single"
                  selected={ops.startDate}
                  onSelect={(day) => day && ops.setStartDate(day)}
                  initialFocus
                  className="p-3"
                />
              </PopoverContent>
            </Popover>
          </div>

          {ops.eligibleMembers.length > 0 ? (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <p className="text-sm font-medium">Carry-forward balances</p>
                <StatusPill>Optional</StatusPill>
              </div>
              <p className="text-xs text-muted-foreground">
                Carry credits and dues from <strong>{ops.pendingCycle?.name}</strong> into the new cycle as opening balances.
              </p>
              {!ops.isOnline ? (
                <InlineNotice tone="warning">
                  <span className="flex items-center gap-1.5">
                    <WifiOff className="h-3.5 w-3.5" />
                    Reconnect to enable carry-forward.
                  </span>
                </InlineNotice>
              ) : null}
              <div className={cn('overflow-hidden rounded-xl border divide-y', !ops.isOnline && 'opacity-75')}>
                <div className="flex items-center justify-between bg-muted/50 px-3 py-2 text-xs">
                  <label className="flex items-center gap-2.5">
                    <Checkbox
                      id="carry-forward-select-all"
                      checked={ops.masterChecked}
                      disabled={!ops.isOnline}
                      onCheckedChange={ops.toggleAll}
                      aria-label="Select all carry-forward balances"
                    />
                    <span className="font-semibold">{ops.masterChecked === true ? 'Deselect all' : 'Select all'}</span>
                  </label>
                  <span className="text-muted-foreground">
                    <strong className="text-foreground">{ops.selectedMembers.length}</strong> of {ops.eligibleMembers.length} selected
                  </span>
                </div>
                <div className="max-h-52 overflow-y-auto divide-y">
                  {ops.eligibleMembers.map((member) => {
                    const checked = ops.carryForwards[member.id] !== false && ops.isOnline;
                    return (
                      <label
                        key={member.id}
                        className={cn(
                          'flex items-center gap-3 px-3 py-2.5',
                          ops.isOnline ? 'cursor-pointer hover:bg-muted/30' : 'cursor-not-allowed',
                          checked ? 'bg-emerald-500/5' : 'opacity-60',
                        )}
                      >
                        <Checkbox
                          checked={checked}
                          disabled={!ops.isOnline}
                          onCheckedChange={(value) => {
                            if (ops.isOnline) {
                              ops.setCarryForwards((previous) => ({ ...previous, [member.id]: Boolean(value) }));
                            }
                          }}
                        />
                        <Avatar className="h-7 w-7 shrink-0 text-xs">
                          <AvatarFallback className="bg-primary/10 font-medium text-primary">{member.avatar}</AvatarFallback>
                        </Avatar>
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{member.name}</span>
                        <span className={cn(
                          'shrink-0 text-sm font-semibold tabular-nums',
                          !checked
                            ? 'text-muted-foreground'
                            : member.balance > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400',
                        )}>
                          {member.balance > 0 ? '+' : '−'}{formatCurrency(Math.abs(member.balance))}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Unchecked members keep their balance in the pending cycle and must be settled manually.
              </p>
            </div>
          ) : null}

          {ops.startError ? <InlineNotice tone="danger" role="alert">{ops.startError}</InlineNotice> : null}
          {!ops.isOnline ? <InlineNotice tone="warning">Starting a cycle needs a connection.</InlineNotice> : null}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => ops.handleStartOpenChange(false)} disabled={ops.isStarting}>Cancel</Button>
          <Button className="gap-2" onClick={() => void ops.handleStart()} disabled={ops.isStarting || !ops.isOnline}>
            {ops.isStarting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {ops.isStarting ? 'Starting…' : 'Start cycle'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
