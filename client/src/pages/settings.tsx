import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CalendarDays,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Globe2,
  Loader2,
  Megaphone,
  Pencil,
  Play,
  RefreshCcw,
  Settings2,
  Share2,
  Scale,
  ShoppingBag,
  Trash2,
  Users,
  Utensils,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { Link } from 'wouter';
import { toast } from 'sonner';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useAuth } from '@/lib/auth-context';
import { useCycleDetails, useMealActions, useMealCycles, useMealMembers, useMealStats, useMessSettings } from '@/lib/meal-context';
import { formatCurrency, formatMealCount } from '@/lib/display-format';
import { NotificationSettingsCard } from '@/components/settings/notification-settings-card';
import { useNotice } from '@/lib/notice-context';
import { NoticeDialog } from '@/components/notice-dialog';
import { useNetworkStatus } from '@/lib/pwa';
import { supabase } from '@/lib/supabase';
import { broadcastSharedUpdate } from '@/lib/shared-update';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/page-header';
import { getDateInTimeZone, getStartOfDayUtcInTimeZone } from '@/lib/date-utils';

// ── Types ────────────────────────────────────────────────────────────────────

type ShareLinkConfig = {
  token: string;
  is_enabled: boolean;
};

const COMMON_TIMEZONES = [
  'Asia/Dhaka', 'Asia/Kolkata', 'Asia/Kathmandu', 'Asia/Karachi', 'Asia/Dubai',
  'Asia/Singapore', 'Asia/Kuala_Lumpur', 'Asia/Tokyo', 'Asia/Seoul', 'Asia/Bangkok',
  'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'America/New_York',
  'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Australia/Sydney', 'UTC',
];
const MESS_TIMEZONES: string[] = typeof Intl.supportedValuesOf === 'function'
  ? Array.from(new Set([...Intl.supportedValuesOf('timeZone'), ...COMMON_TIMEZONES])).sort()
  : COMMON_TIMEZONES;

function MessPreferencesCard({ canManage }: { canManage: boolean }) {
  const settings = useMessSettings();
  const { updateMessSettings } = useMealActions();
  const { isOnline } = useNetworkStatus();
  const [timezone, setTimezone] = useState(settings.timezone);
  const [utilitySplitPolicy, setUtilitySplitPolicy] = useState(settings.utilitySplitPolicy);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTimezone(settings.timezone);
    setUtilitySplitPolicy(settings.utilitySplitPolicy);
  }, [settings.timezone, settings.utilitySplitPolicy]);

  const dirty = timezone !== settings.timezone || utilitySplitPolicy !== settings.utilitySplitPolicy;
  const save = async () => {
    if (!canManage || !isOnline || saving || !dirty) return;
    setSaving(true);
    try {
      await updateMessSettings({ timezone, utilitySplitPolicy });
      toast.success('Mess settings saved');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save mess settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader className="border-b bg-gradient-to-r from-sky-500/[0.07] to-transparent">
        <CardTitle className="flex items-center gap-2 text-lg"><Globe2 className="h-5 w-5 text-sky-600" />Mess settings</CardTitle>
        <p className="text-sm text-muted-foreground">Set the local time zone and how utility costs are shared.</p>
      </CardHeader>
      <CardContent className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
        <label className="space-y-2 text-sm font-medium">
          <span>Mess time zone</span>
          <select
            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            value={timezone}
            disabled={!canManage || !isOnline || saving}
            onChange={(event) => setTimezone(event.target.value)}
          >
            {!MESS_TIMEZONES.includes(timezone) ? <option value={timezone}>{timezone}</option> : null}
            {MESS_TIMEZONES.map((zone) => <option key={zone} value={zone}>{zone.replaceAll('_', ' ')}</option>)}
          </select>
          <span className="block text-xs font-normal text-muted-foreground">Meal dates, dashboards, and reminders follow this time zone.</span>
        </label>

        <label className="space-y-2 text-sm font-medium">
          <span className="flex items-center gap-2"><Scale className="h-4 w-4 text-sky-600" />Utility split</span>
          <select
            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            value={utilitySplitPolicy}
            disabled={!canManage || !isOnline || saving}
            onChange={(event) => setUtilitySplitPolicy(event.target.value as 'equal' | 'prorated')}
          >
            <option value="equal">Equal among cycle members</option>
            <option value="prorated">Prorated by time in the cycle</option>
          </select>
          <span className="block text-xs font-normal text-muted-foreground">The selected policy is saved with each new cycle.</span>
        </label>

        {canManage ? (
          <div className="flex items-center justify-between gap-3 sm:col-span-2">
            {!isOnline ? <span className="text-xs text-muted-foreground">Reconnect to change mess settings.</span> : <span />}
            <Button type="button" onClick={() => void save()} disabled={!dirty || saving || !isOnline}>
              {saving ? 'Saving…' : 'Save mess settings'}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const SHARE_TOKEN_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const SHARE_TOKEN_LENGTH = 6;

function createShareToken() {
  const randomValues = new Uint8Array(SHARE_TOKEN_LENGTH);
  crypto.getRandomValues(randomValues);
  return Array.from(randomValues, (value) => SHARE_TOKEN_ALPHABET[value % SHARE_TOKEN_ALPHABET.length]).join('');
}

// ── Cycle Management Card ─────────────────────────────────────────────────────

function CycleManagementCard() {
  const { activeCycle, pendingCycle } = useMealCycles();
  const { getCycleDetails } = useCycleDetails();
  const { stats } = useMealStats();
  const { members } = useMealMembers();
  const { closeActiveCycle, renameActiveCycle, startNewCycle, suggestCycleName, loadCycleDetails } = useMealActions();
  const { canManageCycles } = useAuth();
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
  // carry-forward: keyed by memberId, true = selected (default), false = deselected
  const [carryForwards, setCarryForwards] = useState<Record<string, boolean>>({});

  const startRename = () => {
    setRenameValue(activeCycle?.name ?? '');
    setIsRenaming(true);
    setTimeout(() => renameInputRef.current?.select(), 50);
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
    // Pre-load pending cycle details so member balances are available for carry-forward
    if (pendingCycle) {
      void loadCycleDetails(pendingCycle.id);
    }
    // Default every member with a credit or due to checked
    const pendingDetails = pendingCycle ? getCycleDetails(pendingCycle.id) : null;
    const defaults: Record<string, boolean> = {};
    if (pendingDetails) {
      for (const m of pendingDetails.members) {
        if (m.balance !== 0) defaults[m.id] = true;
      }
    }
    setCarryForwards(defaults);
    setStartDialogOpen(true);
  };

  const handleStart = async () => {
    if (!isOnline) {
      setStartError('Starting a cycle needs a connection. Reconnect before saving.');
      return;
    }
    if (!cycleName.trim()) { setStartError('Cycle name is required.'); return; }
    setIsStarting(true); setStartError(null);
    try {
      // Carry selected credits and dues with their original signs.
      const pendingDetails = pendingCycle ? getCycleDetails(pendingCycle.id) : null;
      const selectedCarryForwards = isOnline && pendingDetails
        ? pendingDetails.members
          .filter((m) => m.balance !== 0 && carryForwards[m.id] !== false)
          .map((m) => ({ memberId: m.id, amount: Math.round(m.balance * 100) / 100 }))
        : [];
      await startNewCycle(cycleName.trim(), getStartOfDayUtcInTimeZone(startDate, timezone).toISOString(), selectedCarryForwards.length > 0 ? selectedCarryForwards : undefined);
      setStartDialogOpen(false);
    }
    catch (err) { setStartError(err instanceof Error ? err.message : 'Failed to start cycle.'); }
    finally { setIsStarting(false); }
  };

  const startedAt = activeCycle ? new Date(activeCycle.startedAt) : null;
  const durationLabel = startedAt ? formatDistanceToNow(startedAt, { addSuffix: false }) : null;

  return (
    <Card className="overflow-hidden border-border/80 shadow-sm transition-shadow hover:shadow-md">
      <CardHeader className="border-b bg-gradient-to-r from-emerald-500/[0.07] to-transparent p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">Operations</p>
            <CardTitle className="mt-0.5 text-lg font-bold font-heading">Cycle Operations</CardTitle>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground">Keep the current meal cycle organised and ready for settlement.</p>
          </div>
          <div className="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 ring-1 ring-emerald-500/20">
            <RefreshCcw className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-5 sm:p-6 space-y-4">
        {activeCycle ? (
          <div className="overflow-hidden rounded-xl border bg-emerald-500/5">
            {/* Status bar */}
            <div className="flex items-center justify-between gap-3 border-b bg-emerald-500/5 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                <span className="text-xs font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">Active Cycle</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                {durationLabel} · Started {startedAt ? format(startedAt, 'MMM d') : '—'}
              </div>
            </div>
            {/* Name + rename */}
            <div className="flex items-center gap-3 px-4 py-3">
              {isRenaming ? (
                <div className="flex flex-1 items-center gap-2">
                  <Input ref={renameInputRef} value={renameValue} onChange={(e) => setRenameValue(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void saveRename(); if (e.key === 'Escape') cancelRename(); }} className="h-8 text-sm font-semibold" disabled={isSavingName} />
                  <Button size="sm" className="h-8 shrink-0" onClick={() => void saveRename()} disabled={isSavingName}>
                    {isSavingName ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                  </Button>
                  <Button size="sm" variant="ghost" className="h-8 shrink-0" onClick={cancelRename} disabled={isSavingName}><X className="h-3.5 w-3.5" /></Button>
                </div>
              ) : (
                <div className="flex flex-1 items-center gap-2 min-w-0">
                  <p className="truncate text-base font-bold">{activeCycle.name}</p>
                  {canManageCycles && (
                    <button type="button" onClick={startRename} className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" title="Rename cycle">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
            {/* Metrics strip */}
            <div className="grid grid-cols-4 gap-px border-t bg-border">
              {[
                { icon: Users, value: members.length, label: 'Members' },
                { icon: Utensils, value: formatMealCount(stats.totalMealsConsumed), label: 'Meals' },
                { icon: ShoppingBag, value: formatCurrency(stats.totalMealExpenses + stats.totalUtilityExpenses), label: 'Expenses' },
                { icon: Wallet, value: formatCurrency(stats.remainingCash), label: 'Cash' },
              ].map(({ icon: Icon, value, label }) => (
                <div key={label} className="flex flex-col items-center gap-0.5 bg-card px-2 py-2.5 text-center">
                  <Icon className="h-3.5 w-3.5 text-muted-foreground mb-0.5" />
                  <span className="text-sm font-bold leading-none">{value}</span>
                  <span className="text-[9px] uppercase tracking-wide text-muted-foreground">{label}</span>
                </div>
              ))}
            </div>
            {/* Pending warning */}
            {pendingCycle && (
              <div className="flex items-center gap-2 border-t bg-amber-500/5 px-4 py-2.5 text-xs text-amber-700 dark:text-amber-400">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                Pending settlement —{' '}
                <Link href="/app/history" className="font-semibold underline underline-offset-2">go to History to finalize</Link>
              </div>
            )}
            {/* Actions */}
            {canManageCycles && (
              <div className="border-t px-4 py-3">
                <Button
                  variant="outline" size="sm"
                  className="gap-2 border-amber-300 text-amber-700 hover:border-amber-400 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-400 dark:hover:bg-amber-950/30"
                  disabled={!!pendingCycle || !isOnline}
                  title={!isOnline ? 'Reconnect to close the current cycle' : pendingCycle ? 'Finish the pending settlement before closing this cycle' : undefined}
                  onClick={() => { setCloseStep(1); setCloseDialogOpen(true); }}
                >
                  <Archive className="h-4 w-4" />Close Cycle
                </Button>
                {!isOnline ? <p role="status" className="mt-2 text-sm text-amber-700 dark:text-amber-300">Closing a cycle needs a connection. Reconnect before closing.</p> : null}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed p-6 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
              <Play className="h-6 w-6 text-primary" />
            </div>
            <h3 className="font-semibold">No Active Cycle</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {pendingCycle ? 'A cycle is in pending settlement. Start a new one when ready.' : 'Start a new cycle to begin tracking meals, expenses, and deposits.'}
            </p>
            {pendingCycle && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-left text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Settle pending cycle balances in{' '}
                  <Link href="/app/history" className="font-semibold underline underline-offset-2">History</Link>{' '}
                  first for clean accounts.
                </span>
              </div>
            )}
            {canManageCycles && (
              <Button className="mt-4 gap-2" onClick={handleOpenStart}>
                <Play className="h-4 w-4" />Start New Cycle
              </Button>
            )}
          </div>
        )}
      </CardContent>

      {/* Close Cycle Dialog */}
      <Dialog open={closeDialogOpen} onOpenChange={(open) => { setCloseDialogOpen(open); if (!open) setCloseStep(1); }}>
        <DialogContent size="sm">
          {closeStep === 1 ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Archive className="h-5 w-5 text-amber-500" />Close Current Cycle</DialogTitle>
                <DialogDescription>Review the cycle summary before closing.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-2">
                <div className="rounded-xl border bg-secondary/30 p-4 space-y-3">
                  <p className="text-sm font-semibold">{activeCycle?.name}</p>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'Members', value: members.length },
                      { label: 'Total Meals', value: formatMealCount(stats.totalMealsConsumed) },
                      { label: 'Total Expenses', value: formatCurrency(stats.totalMealExpenses + stats.totalUtilityExpenses) },
                      { label: 'Remaining Cash', value: formatCurrency(stats.remainingCash) },
                    ].map(({ label, value }) => (
                      <div key={label} className="rounded-lg bg-card p-2.5 border">
                        <p className="text-xs text-muted-foreground">{label}</p>
                        <p className="text-lg font-bold">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                  <p className="font-semibold">What happens when you close?</p>
                  <ul className="mt-1.5 list-disc list-inside space-y-1 text-xs text-amber-700 dark:text-amber-400">
                    <li>This cycle moves to <strong>Pending Settlement</strong> in History</li>
                    <li>No new cycle starts automatically</li>
                    <li>You can still add corrections in History</li>
                  </ul>
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="ghost" onClick={() => setCloseDialogOpen(false)}>Cancel</Button>
                <Button variant="outline" className="gap-2 border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-400" onClick={() => setCloseStep(2)}>Continue</Button>
              </div>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-amber-700 dark:text-amber-400"><AlertTriangle className="h-5 w-5" />Confirm Close Cycle</DialogTitle>
                <DialogDescription>This action cannot be undone. The cycle will enter pending settlement.</DialogDescription>
              </DialogHeader>
              <p className="text-sm text-muted-foreground py-2">Are you sure you want to close <strong>"{activeCycle?.name}"</strong>? No new cycle will start automatically.</p>
              {!isOnline ? <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">Closing a cycle needs a connection. Reconnect before closing.</p> : null}
              <div className="flex gap-2 justify-end">
                <Button variant="ghost" onClick={() => setCloseStep(1)} disabled={isClosing}>Back</Button>
                <Button variant="destructive" className="gap-2" onClick={() => void handleCloseConfirm()} disabled={isClosing || !isOnline}>
                  {isClosing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}
                  {isClosing ? 'Closing…' : 'Yes, Close Cycle'}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Start New Cycle Dialog */}
      <Dialog open={startDialogOpen} onOpenChange={setStartDialogOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Play className="h-5 w-5 text-emerald-500" />Start New Cycle</DialogTitle>
            <DialogDescription>Name your new cycle and choose a start date.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Cycle Name</label>
              <Input id="settings-new-cycle-name" value={cycleName} onChange={(e) => { setCycleName(e.target.value); setStartError(null); }} placeholder="e.g. Meal_Sep-26" onKeyDown={(e) => { if (e.key === 'Enter') void handleStart(); }} autoFocus />
              <p className="text-xs text-muted-foreground">A descriptive name helps identify this cycle in history later.</p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Start Date</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal">
                    <CalendarDays className="mr-2 h-4 w-4" />{format(startDate, 'PPP')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto rounded-xl p-0 shadow-xl" align="start">
                  <Calendar mode="single" selected={startDate} onSelect={(d) => d && setStartDate(d)} initialFocus className="p-3" />
                </PopoverContent>
              </Popover>
            </div>

            {/* ── Carry-Forward Section (only when pending cycle has eligible members) ── */}
            {(() => {
              const pendingDetails = pendingCycle ? getCycleDetails(pendingCycle.id) : null;
              const eligibleMembers = pendingDetails?.members.filter((m) => m.balance !== 0) ?? [];
              if (eligibleMembers.length === 0) return null;

              const totalEligible = eligibleMembers.length;
              const selectedMembers = eligibleMembers.filter((m) => carryForwards[m.id] !== false);
              const selectedCount = selectedMembers.length;
              const selectedCredits = selectedMembers.reduce((sum, m) => sum + Math.max(0, m.balance), 0);
              const selectedDues = selectedMembers.reduce((sum, m) => sum + Math.max(0, -m.balance), 0);

              const masterChecked: boolean | 'indeterminate' =
                selectedCount === 0
                  ? false
                  : selectedCount === totalEligible
                    ? true
                    : 'indeterminate';

              const toggleAll = () => {
                if (!isOnline) return;
                const nextVal = masterChecked !== true;
                const updated: Record<string, boolean> = { ...carryForwards };
                for (const m of eligibleMembers) {
                  updated[m.id] = nextVal;
                }
                setCarryForwards(updated);
              };

              return (
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <label className="text-sm font-medium text-foreground">Carry-Forward Balances</label>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                      Optional
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Carry member credits and dues from <strong>{pendingCycle?.name}</strong> into the new cycle as opening balances.
                  </p>

                  {!isOnline && (
                    <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
                      <WifiOff className="h-3.5 w-3.5 shrink-0" />
                      <span>Reconnect to enable carry-forward.</span>
                    </div>
                  )}

                  <div className={cn(
                    "rounded-xl border bg-card overflow-hidden divide-y",
                    !isOnline && "opacity-75"
                  )}>
                    {/* Master Sub-Header Bar */}
                    <div className="flex items-center justify-between bg-muted/50 px-3 py-2 text-xs select-none">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <label
                              className={cn(
                                "flex items-center gap-2.5",
                                isOnline ? "cursor-pointer" : "cursor-not-allowed"
                              )}
                            >
                              <Checkbox
                                id="carry-forward-select-all"
                                checked={masterChecked}
                                disabled={!isOnline}
                                onCheckedChange={toggleAll}
                                className="shrink-0"
                                aria-label="Select all carry-forward balances"
                              />
                              <span className="font-semibold text-foreground">
                                {masterChecked === true ? 'Deselect all' : 'Select all'}
                              </span>
                            </label>
                          </TooltipTrigger>
                          {!isOnline && (
                            <TooltipContent side="top">
                              Reconnect to enable carry-forward
                            </TooltipContent>
                          )}
                        </Tooltip>
                      </TooltipProvider>

                      <div className="flex items-center gap-2 font-medium">
                        <span className="text-muted-foreground">
                          <strong className="text-foreground">{selectedCount}</strong> of {totalEligible} selected
                        </span>
                        {(selectedCredits > 0 || selectedDues > 0) && isOnline && (
                          <span className="flex flex-wrap justify-end gap-x-2 rounded-md bg-muted px-1.5 py-0.5 text-xs font-semibold">
                            {selectedCredits > 0 && <span className="text-emerald-600 dark:text-emerald-400">+{formatCurrency(selectedCredits)}</span>}
                            {selectedDues > 0 && <span className="text-rose-600 dark:text-rose-400">−{formatCurrency(selectedDues)}</span>}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Member List */}
                    <div className="max-h-52 overflow-y-auto divide-y">
                      {eligibleMembers.map((m) => {
                        const checked = carryForwards[m.id] !== false && isOnline;
                        return (
                          <TooltipProvider key={m.id}>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <label
                                  className={cn(
                                    'flex items-center gap-3 px-3 py-2.5 transition-colors select-none',
                                    isOnline ? 'cursor-pointer hover:bg-muted/30' : 'cursor-not-allowed',
                                    checked ? 'bg-emerald-500/5' : 'opacity-60',
                                  )}
                                >
                                  <Checkbox
                                    id={`carry-forward-${m.id}`}
                                    checked={checked}
                                    disabled={!isOnline}
                                    onCheckedChange={(val) => {
                                      if (!isOnline) return;
                                      setCarryForwards((prev) => ({ ...prev, [m.id]: Boolean(val) }));
                                    }}
                                    className="shrink-0"
                                  />
                                  <Avatar className="h-7 w-7 shrink-0 text-xs">
                                    <AvatarFallback className="bg-primary/10 text-primary font-medium">{m.avatar}</AvatarFallback>
                                  </Avatar>
                                  <span className="flex-1 text-sm font-medium truncate">{m.name}</span>
                                  <span className={cn(
                                    "shrink-0 text-sm font-bold",
                                    !checked ? "text-muted-foreground" : m.balance > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                                  )}>
                                    {m.balance > 0 ? '+' : '−'}{formatCurrency(Math.abs(m.balance))}
                                  </span>
                                </label>
                              </TooltipTrigger>
                              {!isOnline && (
                                <TooltipContent side="top">
                                  Reconnect to enable carry-forward
                                </TooltipContent>
                              )}
                            </Tooltip>
                          </TooltipProvider>
                        );
                      })}
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Unchecked members keep their balance in the pending cycle and must be settled manually.
                  </p>
                </div>
              );
            })()}

            {startError && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-400">{startError}</p>}
            {!isOnline ? <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">Starting a cycle needs a connection. Reconnect before saving.</p> : null}
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setStartDialogOpen(false)} disabled={isStarting}>Cancel</Button>
            <Button className="gap-2" onClick={() => void handleStart()} disabled={isStarting || !isOnline}>
              {isStarting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {isStarting ? 'Starting…' : 'Start Cycle'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

// ── Share Settings Card ───────────────────────────────────────────────────────

function ShareSettingsCard({ canManageSharing }: { canManageSharing: boolean }) {
  const { user, profile } = useAuth();
  const [config, setConfig] = useState<ShareLinkConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'disable' | 'regenerate' | null>(null);

  useEffect(() => {
    if (!user?.id || !profile?.mess_id) {
      setConfig(null);
      setLoading(false);
      return;
    }
    let active = true;
    const loadConfig = async () => {
      try {
        setLoading(true); setError(null);
        const { data, error: fetchError } = await supabase
          .from('share_links')
          .select('token, is_enabled')
          .eq('mess_id', profile.mess_id)
          .maybeSingle();
        if (fetchError) throw fetchError;
        if (active) setConfig(data ? { token: data.token, is_enabled: data.is_enabled } : null);
      } catch (caughtError) {
        if (!active) return;
        console.error('Error loading share link config:', caughtError);
        setError('Unable to load share settings. Run the share_links SQL setup first if needed.');
      } finally { if (active) setLoading(false); }
    };
    void loadConfig();
    return () => { active = false; };
  }, [profile?.mess_id, user?.id]);

  const shareUrl = config?.token ? `${window.location.origin}/shared/${config.token}` : '';
  const mealCode = config?.token ?? '';

  const upsertConfig = async (nextConfig: ShareLinkConfig) => {
    if (!canManageSharing || !user?.id || !profile?.mess_id || working) return null;
    setWorking(true); setError(null); setMessage(null);
    try {
      const payload = {
        user_id: user.id,
        profile_id: user.id,
        mess_id: profile.mess_id,
        token: nextConfig.token,
        is_enabled: nextConfig.is_enabled,
        updated_at: new Date().toISOString(),
      };
      const { data, error: upsertError } = await supabase
        .from('share_links')
        .upsert(payload, { onConflict: 'mess_id' })
        .select('token, is_enabled')
        .single();
      if (upsertError) throw upsertError;
      if (!data) throw new Error('Unable to save share settings.');
      await broadcastSharedUpdate(data.is_enabled);
      setConfig({ token: data.token, is_enabled: data.is_enabled }); return data;
    } catch (caughtError: any) {
      console.error('Error saving share config:', caughtError);
      setError(caughtError?.message || 'Unable to update the share link right now.'); return null;
    } finally { setWorking(false); }
  };

  const handleEnableSharing = async () => { const saved = await upsertConfig({ token: config?.token ?? createShareToken(), is_enabled: true }); if (saved) setMessage('Sharing is enabled. You can now copy the public view link.'); };
  const handleDisableSharing = async () => { if (!config) return; const saved = await upsertConfig({ token: config.token, is_enabled: false }); if (saved) setMessage('Sharing is disabled. The old link will no longer work.'); };
  const handleRegenerate = async () => {
    const oldToken = config?.token;
    const saved = await upsertConfig({ token: createShareToken(), is_enabled: true });
    if (!saved) return;
    if (oldToken && oldToken !== saved.token) {
      try {
        const { data } = await supabase.auth.getSession();
        const response = await fetch('/api/push/shared/cleanup-stale', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(data.session?.access_token ? { Authorization: `Bearer ${data.session.access_token}` } : {}) },
          body: JSON.stringify({ oldToken }),
        });
        if (!response.ok) throw new Error('The previous link was replaced, but its push subscriptions could not be removed.');
      } catch (cleanupError) {
        setError(cleanupError instanceof Error ? cleanupError.message : 'The previous link was replaced, but its push subscriptions could not be removed.');
      }
    }
    setMessage('A new share link was generated. The previous link is now invalid.');
  };
  const confirmPendingAction = async () => {
    const action = confirmAction;
    setConfirmAction(null);
    if (action === 'disable') await handleDisableSharing();
    if (action === 'regenerate') await handleRegenerate();
  };
  const handleCopy = async () => {
    if (!shareUrl || !config?.is_enabled) return;
    try { await navigator.clipboard.writeText(shareUrl); setMessage('Shared link copied to clipboard.'); setError(null); }
    catch { setError('Unable to copy the link. Copy it manually from the field below.'); }
  };
  const handleCopyMealCode = async () => {
    if (!mealCode || !config?.is_enabled) return;
    try { await navigator.clipboard.writeText(mealCode); setMessage('Meal Code copied to clipboard.'); setError(null); }
    catch { setError('Unable to copy the Meal Code right now. Copy it manually from the field below.'); }
  };

  return (
    <Card className="overflow-hidden border-border/80 shadow-sm transition-shadow hover:shadow-md">
      <CardHeader className="border-b bg-gradient-to-r from-sky-500/[0.07] to-transparent p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-600 dark:text-sky-400">Access</p>
            <CardTitle className="mt-0.5 text-lg font-bold font-heading">Public Sharing</CardTitle>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground">Control your read-only shared view link and meal code.</p>
          </div>
          <div className="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 ring-1 ring-sky-500/20">
            <Share2 className="h-4.5 w-4.5 text-sky-600 dark:text-sky-400" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between rounded-xl border bg-secondary/30 px-4 py-3">
          <div>
            <p className="text-sm font-medium">Sharing status</p>
            {loading ? <Skeleton className="mt-1 h-3.5 w-16" /> : (
              <p className={cn('mt-1 inline-flex rounded-full px-2 py-0.5 text-xs font-semibold', config?.is_enabled ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-muted text-muted-foreground')}>
                {config?.is_enabled ? '● Enabled' : '○ Disabled'}
              </p>
            )}
          </div>
          {canManageSharing ? (
            <Button variant={config?.is_enabled ? 'outline' : 'default'} size="sm" onClick={() => config?.is_enabled ? setConfirmAction('disable') : void handleEnableSharing()} disabled={loading || working}>
              {config?.is_enabled ? 'Disable' : 'Enable Share'}
            </Button>
          ) : null}
        </div>
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Public Link</label>
          <div className="flex gap-2">
            <Input value={shareUrl} readOnly placeholder="Enable sharing to generate a public link" className="font-mono text-xs" />
            <Button type="button" variant="outline" size="icon" onClick={handleCopy} disabled={!config?.is_enabled || !shareUrl} title="Copy link"><Copy className="h-4 w-4" /></Button>
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Meal Code</label>
          <div className="flex gap-2">
            <Input value={mealCode} readOnly placeholder="Enable sharing to generate a Meal Code" className="font-mono text-sm font-bold tracking-widest" />
            <Button type="button" variant="outline" size="sm" onClick={handleCopyMealCode} disabled={!config?.is_enabled || !mealCode}>Copy Code</Button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 border-t pt-4">
          {config?.is_enabled && shareUrl ? (
            <Button type="button" variant="outline" size="sm" className="gap-1.5" asChild>
              <a href={shareUrl} target="_blank" rel="noreferrer"><ExternalLink className="h-3.5 w-3.5" />Open Shared View</a>
            </Button>
          ) : (
            <Button type="button" variant="outline" size="sm" className="gap-1.5" disabled><ExternalLink className="h-3.5 w-3.5" />Open Shared View</Button>
          )}
          {canManageSharing ? (
            <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setConfirmAction('regenerate')} disabled={loading || working}><RefreshCcw className="h-3.5 w-3.5" />Regenerate Link</Button>
          ) : null}
        </div>
        {message && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400">{message}</p>}
        {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-400">{error}</p>}
      </CardContent>
      <AlertDialog open={confirmAction !== null} onOpenChange={(open) => { if (!open) setConfirmAction(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmAction === 'disable' ? 'Disable public sharing?' : 'Regenerate share link?'}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmAction === 'disable'
                ? 'The current public link and Meal Code will stop working immediately.'
                : 'The current public link and Meal Code will stop working immediately. Anyone using them will need the new link or code.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmPendingAction()}>
              {confirmAction === 'disable' ? 'Disable sharing' : 'Regenerate link'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}



// ── Notice Settings Card ──────────────────────────────────────────────────────

function NoticeSettingsCard() {
  const { notice, loading, deleteNotice } = useNotice();
  const [showPost, setShowPost] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleDelete = async () => {
    if (!notice || deleting) return;
    setDeleting(true);
    const ok = await deleteNotice(notice.id);
    setDeleting(false);
    if (ok) setMessage('Notice removed successfully.');
  };

  return (
    <>
      <Card className="overflow-hidden border-border/80 shadow-sm transition-shadow hover:shadow-md">
        <CardHeader className="border-b bg-gradient-to-r from-amber-500/[0.07] to-transparent p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-600 dark:text-amber-400">Communication</p>
              <CardTitle className="mt-0.5 text-lg font-bold font-heading">Notice Board</CardTitle>
              <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
                Publish a time-limited announcement for all mess members, coordinators and managers.
              </p>
            </div>
            <div className="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 ring-1 ring-amber-500/20">
              <Megaphone className="h-4.5 w-4.5 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-5 sm:p-6 space-y-5">
          {/* Loading */}
          {loading && (
            <div className="space-y-2 rounded-xl border bg-secondary/20 p-4">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          )}

          {/* Active notice preview */}
          {!loading && notice && (
            <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800 dark:bg-emerald-950/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  <p className="text-xs font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">Active Notice</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 gap-1.5 border-emerald-200 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:text-emerald-400"
                    onClick={() => setShowEdit(true)}
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 gap-1.5 border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400"
                    onClick={handleDelete}
                    disabled={deleting}
                  >
                    {deleting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                    Remove
                  </Button>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground whitespace-pre-wrap break-words line-clamp-3">{notice.content}</p>
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  Expires {formatDistanceToNow(parseISO(notice.expiresAt), { addSuffix: true })}
                  {' '}({format(parseISO(notice.expiresAt), 'dd MMM yyyy, hh:mm a')})
                </p>
              </div>
            </div>
          )}

          {/* Post new notice CTA */}
          {!loading && (
            <Button
              type="button"
              className="gap-2 w-full sm:w-auto"
              onClick={() => setShowPost(true)}
            >
              <Megaphone className="h-4 w-4" />
              {notice ? 'Post New Notice (replaces active)' : 'Post a Notice'}
            </Button>
          )}

          {message && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400">
              {message}
            </p>
          )}
        </CardContent>
      </Card>

      {showPost && <NoticeDialog mode="post" open={showPost} onOpenChange={setShowPost} />}
      {showEdit && <NoticeDialog mode="edit" open={showEdit} onOpenChange={setShowEdit} />}
    </>
  );
}

// ── Settings Page ─────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const { profile, canManageCycles } = useAuth();
  const isMember = profile?.role === 'member';
  const isManager = profile?.role === 'manager';
  const canViewSharing = isManager || profile?.role === 'coordinator';

  if (isMember) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 pb-16 sm:pb-20">
        <PageHeader icon={Settings2} title="Settings" description="Manage your reminder and notification preferences." descriptionClassName="block text-xs sm:text-sm" />

        <MessPreferencesCard canManage={false} />

        <section id="notifications" className="scroll-mt-20">
          <NotificationSettingsCard />
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-16 sm:space-y-10 sm:pb-20">
      <PageHeader icon={Settings2} title="Settings" description="Manage your cycle, shared view, notices, and reminders from one place." />

      <MessPreferencesCard canManage={isManager} />

      {canManageCycles && (
        <section id="cycle-operations" className="scroll-mt-20">
          <CycleManagementCard />
        </section>
      )}

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-6">
        {canViewSharing ? (
          <section id="public-access" className="scroll-mt-20">
            <ShareSettingsCard canManageSharing={isManager} />
          </section>
        ) : null}

        <section id="notifications" className="scroll-mt-20">
          <NotificationSettingsCard />
        </section>
      </div>

      <section id="notice-board" className="scroll-mt-20">
        <NoticeSettingsCard />
      </section>
    </div>
  );
}
