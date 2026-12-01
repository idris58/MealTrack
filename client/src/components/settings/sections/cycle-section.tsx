/** Cycle operations — migrated from settings.tsx with its full dialogs intact. */

import { useRef, useState } from 'react';
import { format, formatDistanceToNow } from 'date-fns';
import { Link } from 'wouter';
import {
  AlertTriangle, Archive, CalendarDays, CheckCircle2, Clock, Loader2, Pencil, Play,
  RefreshCcw, ShoppingBag, Users, Utensils, Wallet, WifiOff, X,
} from 'lucide-react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  useCycleDetails, useMealActions, useMealCycles, useMealMembers, useMealStats, useMessSettings,
} from '@/lib/meal-context';
import { formatCurrency, formatMealCount } from '@/lib/display-format';
import { useNetworkStatus } from '@/lib/pwa';
import { getDateInTimeZone, getStartOfDayUtcInTimeZone } from '@/lib/date-utils';
import { cn } from '@/lib/utils';
import { InlineNotice, SettingsCard, StatusPill } from '../settings-primitives';
import type { SettingsAccess } from '../settings-access';

export function CycleSection({ access, headingId }: { access: SettingsAccess; headingId?: string }) {
  const { activeCycle, pendingCycle } = useMealCycles();
  const { getCycleDetails } = useCycleDetails();
  const { stats } = useMealStats();
  const { members } = useMealMembers();
  const { closeActiveCycle, renameActiveCycle, startNewCycle, suggestCycleName, loadCycleDetails } = useMealActions();
  const { isOnline } = useNetworkStatus();
  const { timezone } = useMessSettings();

  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [isSavingName, setIsSavingName] = useState(false);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [closeStep, setCloseStep] = useState<1 | 2>(1);
  const [isClosing, setIsClosing] = useState(false);
  const [startDialogOpen, setStartDialogOpen] = useState(false);
  const [cycleName, setCycleName] = useState('');
  const [startDate, setStartDate] = useState<Date>(() => getDateInTimeZone(new Date(), timezone));
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [carryForwards, setCarryForwards] = useState<Record<string, boolean>>({});

  if (!access.manageCycles) return null;

  const startRename = () => {
    setRenameValue(activeCycle?.name ?? '');
    setIsRenaming(true);
    window.setTimeout(() => renameInputRef.current?.select(), 50);
  };
  const cancelRename = () => { setIsRenaming(false); setRenameValue(''); };
  const saveRename = async () => {
    if (!renameValue.trim() || renameValue.trim() === activeCycle?.name) { cancelRename(); return; }
    setIsSavingName(true);
    try { await renameActiveCycle(renameValue.trim()); setIsRenaming(false); }
    finally { setIsSavingName(false); }
  };
  const handleCloseConfirm = async () => {
    if (!isOnline) return;
    setIsClosing(true);
    try { await closeActiveCycle(); setCloseDialogOpen(false); setCloseStep(1); }
    finally { setIsClosing(false); }
  };
  const handleOpenStart = () => {
    const messNow = getDateInTimeZone(new Date(), timezone);
    setCycleName(suggestCycleName(messNow));
    setStartDate(messNow); setStartError(null);
    if (pendingCycle) void loadCycleDetails(pendingCycle.id);
    const pendingDetails = pendingCycle ? getCycleDetails(pendingCycle.id) : null;
    const defaults: Record<string, boolean> = {};
    if (pendingDetails) for (const member of pendingDetails.members) if (member.balance !== 0) defaults[member.id] = true;
    setCarryForwards(defaults);
    setStartDialogOpen(true);
  };
  const handleStart = async () => {
    if (!isOnline) { setStartError('Starting a cycle needs a connection. Reconnect before saving.'); return; }
    if (!cycleName.trim()) { setStartError('Cycle name is required.'); return; }
    setIsStarting(true); setStartError(null);
    try {
      const pendingDetails = pendingCycle ? getCycleDetails(pendingCycle.id) : null;
      const selected = pendingDetails
        ? pendingDetails.members
          .filter((member) => member.balance !== 0 && carryForwards[member.id] !== false)
          .map((member) => ({ memberId: member.id, amount: Math.round(member.balance * 100) / 100 }))
        : [];
      await startNewCycle(cycleName.trim(), getStartOfDayUtcInTimeZone(startDate, timezone).toISOString(), selected.length ? selected : undefined);
      setStartDialogOpen(false);
    } catch (caught) {
      setStartError(caught instanceof Error ? caught.message : 'Failed to start cycle.');
    } finally { setIsStarting(false); }
  };

  const startedAt = activeCycle ? new Date(activeCycle.startedAt) : null;
  const durationLabel = startedAt ? formatDistanceToNow(startedAt) : null;

  const metrics = [
    { icon: Users, value: String(members.length), label: 'Members' },
    { icon: Utensils, value: formatMealCount(stats.totalMealsConsumed), label: 'Meals' },
    { icon: ShoppingBag, value: formatCurrency(stats.totalMealExpenses + stats.totalUtilityExpenses), label: 'Expenses' },
    { icon: Wallet, value: formatCurrency(stats.remainingCash), label: 'Cash' },
  ];

  const pendingDetails = pendingCycle ? getCycleDetails(pendingCycle.id) : null;
  const eligibleMembers = pendingDetails?.members.filter((member) => member.balance !== 0) ?? [];
  const selectedMembers = eligibleMembers.filter((member) => carryForwards[member.id] !== false);
  const masterChecked: boolean | 'indeterminate' = !selectedMembers.length
    ? false : selectedMembers.length === eligibleMembers.length ? true : 'indeterminate';
  const toggleAll = () => {
    if (!isOnline) return;
    const next = masterChecked !== true;
    const updated = { ...carryForwards };
    for (const member of eligibleMembers) updated[member.id] = next;
    setCarryForwards(updated);
  };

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
          <div className="rounded-xl border bg-emerald-500/[0.04]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-emerald-500/[0.04] px-4 py-2.5">
              <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" /></span>
                Active cycle
              </span>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Clock className="h-3 w-3" />{durationLabel} · Started {startedAt ? format(startedAt, 'MMM d') : '—'}</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-3">
              {isRenaming ? (
                <div className="flex w-full items-center gap-2">
                  <Input ref={renameInputRef} value={renameValue} onChange={(event) => setRenameValue(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void saveRename(); if (event.key === 'Escape') cancelRename(); }} className="h-8 text-sm font-semibold" disabled={isSavingName} />
                  <Button size="sm" className="h-8 shrink-0" onClick={() => void saveRename()} disabled={isSavingName}>{isSavingName ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}</Button>
                  <Button size="sm" variant="ghost" className="h-8 shrink-0" onClick={cancelRename} aria-label="Cancel rename"><X className="h-3.5 w-3.5" /></Button>
                </div>
              ) : (
                <>
                  <p className="min-w-0 flex-1 truncate font-heading text-base font-semibold">{activeCycle.name}</p>
                  <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={startRename} aria-label="Rename cycle"><Pencil className="h-3.5 w-3.5" /></Button>
                </>
              )}
            </div>
            <div className="grid grid-cols-2 gap-px border-t bg-border sm:grid-cols-4">
              {metrics.map(({ icon: Icon, value, label }) => (
                <div key={label} className="flex flex-col items-center gap-0.5 bg-card px-2 py-2.5 text-center">
                  <Icon className="mb-0.5 h-3.5 w-3.5 text-muted-foreground" />
                  <span className="font-heading text-sm font-semibold tabular-nums leading-none">{value}</span>
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</span>
                </div>
              ))}
            </div>
            {pendingCycle ? (
              <div className="flex items-center gap-2 border-t bg-amber-500/[0.06] px-4 py-2.5 text-xs text-amber-700 dark:text-amber-400">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />Pending settlement —{' '}
                <Link href="/app/history" className="font-semibold underline underline-offset-2">go to History to finalize</Link>
              </div>
            ) : null}
            <div className="border-t px-4 py-3">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="inline-flex">
                      <Button type="button" variant="outline" size="sm" className="gap-2" disabled={!!pendingCycle || !isOnline} onClick={() => { setCloseStep(1); setCloseDialogOpen(true); }}>
                        <Archive className="h-4 w-4" />Close cycle
                      </Button>
                    </span>
                  </TooltipTrigger>
                  {pendingCycle ? <TooltipContent>Finish the pending settlement before closing this cycle.</TooltipContent> : !isOnline ? <TooltipContent>Reconnect to close the current cycle.</TooltipContent> : null}
                </Tooltip>
              </TooltipProvider>
              {!isOnline ? <p role="status" className="mt-2 text-xs text-amber-700 dark:text-amber-400">Closing a cycle needs a connection.</p> : null}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed p-6 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10"><Play className="h-6 w-6 text-primary" /></div>
          <h4 className="font-heading font-semibold">No active cycle</h4>
          <p className="mt-1 text-sm text-muted-foreground">{pendingCycle ? 'A cycle is in pending settlement. Start a new one when ready.' : 'Start a new cycle to begin tracking meals, expenses and deposits.'}</p>
          {pendingCycle ? (
            <div className="mx-auto mt-3 flex max-w-md items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-left text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" /><span>Settle pending balances in <Link href="/app/history" className="font-semibold underline">History</Link> first for clean accounts.</span>
            </div>
          ) : null}
          <Button type="button" className="mt-4 gap-2" onClick={handleOpenStart}><Play className="h-4 w-4" />Start new cycle</Button>
        </div>
      )}

      <Dialog open={closeDialogOpen} onOpenChange={(open) => { setCloseDialogOpen(open); if (!open) setCloseStep(1); }}>
        <DialogContent size="sm">
          {closeStep === 1 ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Archive className="h-5 w-5 text-amber-500" />Close current cycle</DialogTitle>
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
                      <div key={label} className="rounded-lg border bg-card p-2.5"><p className="text-xs text-muted-foreground">{label}</p><p className="font-heading text-lg font-semibold tabular-nums">{value}</p></div>
                    ))}
                  </div>
                </div>
                <InlineNotice tone="warning">Closing moves this cycle to Pending Settlement in History. No new cycle starts automatically.</InlineNotice>
              </div>
              <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setCloseDialogOpen(false)}>Cancel</Button><Button variant="outline" onClick={() => setCloseStep(2)}>Continue</Button></div>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-amber-700 dark:text-amber-400"><AlertTriangle className="h-5 w-5" />Confirm close cycle</DialogTitle>
                <DialogDescription>This cannot be undone. The cycle enters pending settlement.</DialogDescription>
              </DialogHeader>
              <p className="py-2 text-sm text-muted-foreground">Close <strong>{activeCycle?.name}</strong>? No new cycle will start automatically.</p>
              {!isOnline ? <InlineNotice tone="warning">Reconnect before closing.</InlineNotice> : null}
              <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setCloseStep(1)} disabled={isClosing}>Back</Button><Button variant="destructive" className="gap-2" onClick={() => void handleCloseConfirm()} disabled={isClosing || !isOnline}>{isClosing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}{isClosing ? 'Closing…' : 'Yes, close cycle'}</Button></div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={startDialogOpen} onOpenChange={setStartDialogOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Play className="h-5 w-5 text-emerald-500" />Start new cycle</DialogTitle><DialogDescription>Name the cycle and choose its start date.</DialogDescription></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label htmlFor="settings-new-cycle-name" className="text-sm font-medium">Cycle name</label>
              <Input id="settings-new-cycle-name" value={cycleName} onChange={(event) => { setCycleName(event.target.value); setStartError(null); }} placeholder="e.g. Meal_Sep-26" autoFocus onKeyDown={(event) => { if (event.key === 'Enter') void handleStart(); }} />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Start date</label>
              <Popover>
                <PopoverTrigger asChild><Button variant="outline" className="w-full justify-start text-left font-normal"><CalendarDays className="mr-2 h-4 w-4" />{format(startDate, 'PPP')}</Button></PopoverTrigger>
                <PopoverContent className="w-auto rounded-xl p-0 shadow-xl" align="start"><Calendar mode="single" selected={startDate} onSelect={(day) => day && setStartDate(day)} initialFocus className="p-3" /></PopoverContent>
              </Popover>
            </div>

            {eligibleMembers.length > 0 ? (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2"><Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /><p className="text-sm font-medium">Carry-forward balances</p><StatusPill>Optional</StatusPill></div>
                <p className="text-xs text-muted-foreground">Carry credits and dues from <strong>{pendingCycle?.name}</strong> into the new cycle as opening balances.</p>
                {!isOnline ? <InlineNotice tone="warning"><span className="flex items-center gap-1.5"><WifiOff className="h-3.5 w-3.5" />Reconnect to enable carry-forward.</span></InlineNotice> : null}
                <div className={cn('overflow-hidden rounded-xl border divide-y', !isOnline && 'opacity-75')}>
                  <div className="flex items-center justify-between bg-muted/50 px-3 py-2 text-xs">
                    <label className="flex items-center gap-2.5"><Checkbox id="carry-forward-select-all" checked={masterChecked} disabled={!isOnline} onCheckedChange={toggleAll} aria-label="Select all carry-forward balances" /><span className="font-semibold">{masterChecked === true ? 'Deselect all' : 'Select all'}</span></label>
                    <span className="text-muted-foreground"><strong className="text-foreground">{selectedMembers.length}</strong> of {eligibleMembers.length} selected</span>
                  </div>
                  <div className="max-h-52 overflow-y-auto divide-y">
                    {eligibleMembers.map((member) => {
                      const checked = carryForwards[member.id] !== false && isOnline;
                      return (
                        <label key={member.id} className={cn('flex items-center gap-3 px-3 py-2.5', isOnline ? 'cursor-pointer hover:bg-muted/30' : 'cursor-not-allowed', checked ? 'bg-emerald-500/5' : 'opacity-60')}>
                          <Checkbox checked={checked} disabled={!isOnline} onCheckedChange={(value) => { if (isOnline) setCarryForwards((previous) => ({ ...previous, [member.id]: Boolean(value) })); }} />
                          <Avatar className="h-7 w-7 shrink-0 text-xs"><AvatarFallback className="bg-primary/10 font-medium text-primary">{member.avatar}</AvatarFallback></Avatar>
                          <span className="min-w-0 flex-1 truncate text-sm font-medium">{member.name}</span>
                          <span className={cn('shrink-0 text-sm font-semibold tabular-nums', !checked ? 'text-muted-foreground' : member.balance > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')}>{member.balance > 0 ? '+' : '−'}{formatCurrency(Math.abs(member.balance))}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">Unchecked members keep their balance in the pending cycle and must be settled manually.</p>
              </div>
            ) : null}

            {startError ? <InlineNotice tone="danger" role="alert">{startError}</InlineNotice> : null}
            {!isOnline ? <InlineNotice tone="warning">Starting a cycle needs a connection.</InlineNotice> : null}
          </div>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setStartDialogOpen(false)} disabled={isStarting}>Cancel</Button><Button className="gap-2" onClick={() => void handleStart()} disabled={isStarting || !isOnline}>{isStarting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}{isStarting ? 'Starting…' : 'Start cycle'}</Button></div>
        </DialogContent>
      </Dialog>
    </SettingsCard>
  );
}
