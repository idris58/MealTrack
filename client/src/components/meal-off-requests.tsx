import { useEffect, useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import {
  CalendarDays, Check, ClipboardList, Loader2, MessageSquareText,
  Plus, UtensilsCrossed, X,
} from 'lucide-react';
import { toast } from 'sonner';
import type { Member } from '@/lib/meal-context';
import { useMealOffRequests, useMessSettings, type MealOffRequest, type MealOffRequestStatus, type MealPeriod as MealPeriodType } from '@/lib/meal-context';
import { getDateKeyInTimeZone } from '@/lib/date-utils';
import { supabase } from '@/lib/supabase';
import { triggerMealOffSubmitPush, triggerMealOffDecisionPush } from '@/lib/push-triggers';
import { useNetworkStatus } from '@/lib/pwa';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

type RequestStatus = MealOffRequestStatus;
type MealPeriod = MealPeriodType;

type MealOffRequestsProps = {
  activeCycleId: string;
  members: Member[];
  profile: { id: string; mess_id: string | null; role: 'manager' | 'coordinator' | 'member' };
  canOperateMeals: boolean;
  /** Allow the page header to drive the dialog instead of the built-in trigger. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
};

const periodOptions: Array<{ value: MealPeriod; label: string; helper: string }> = [
  { value: 'all_day', label: 'All meals', helper: 'Away for the day' },
  { value: 'lunch', label: 'Lunch', helper: 'Skip lunch only' },
  { value: 'dinner', label: 'Dinner', helper: 'Skip dinner only' },
];

const statusStyle: Record<RequestStatus, string> = {
  pending: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  approved: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  declined: 'border-destructive/25 bg-destructive/10 text-destructive',
  cancelled: 'border-border bg-muted text-muted-foreground',
};

function requestDates(request: MealOffRequest) {
  const start = parseISO(request.start_date);
  const end = parseISO(request.end_date);
  return request.start_date === request.end_date
    ? format(start, 'EEE, MMM d')
    : `${format(start, 'MMM d')} – ${format(end, 'MMM d')}`;
}

function periodLabel(period: MealPeriod) {
  return periodOptions.find((option) => option.value === period)?.label ?? 'All meals';
}

function StatusPill({ status }: { status: RequestStatus }) {
  return (
    <span className={cn(
      'shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize',
      statusStyle[status],
    )}>
      {status}
    </span>
  );
}

function RequestRow({
  request, memberName, isStaff, busyId, isOnline, onApprove, onDecline, onCancel,
}: {
  request: MealOffRequest;
  memberName?: string;
  isStaff: boolean;
  busyId: string | null;
  isOnline: boolean;
  onApprove: (request: MealOffRequest) => void;
  onDecline: (request: MealOffRequest) => void;
  onCancel: (request: MealOffRequest) => void;
}) {
  const isBusy = busyId === request.id;
  const canReview = isStaff && request.status === 'pending';
  const canCancel = !isStaff && request.status === 'pending';

  return (
    <div className="rounded-xl border bg-card p-3.5 shadow-sm transition-shadow hover:shadow-md sm:p-4">
      <div className="flex gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-heading text-sm font-semibold leading-tight text-foreground">
              {isStaff ? memberName ?? 'Member' : `${periodLabel(request.meal_period)} off`}
            </p>
            {isStaff ? <span className="text-xs text-muted-foreground">· {periodLabel(request.meal_period)}</span> : null}
            <StatusPill status={request.status} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{requestDates(request)}</span>
            <span>{request.start_date === request.end_date ? 'One day' : 'Date range'}</span>
          </div>
          {request.note ? <p className="mt-2 line-clamp-2 text-sm leading-5 text-muted-foreground">{request.note}</p> : null}
        </div>
      </div>
      {canReview || canCancel ? (
        <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t pt-3">
          {canReview ? (
            <>
              <Button variant="outline" size="sm" className="gap-1.5" disabled={isBusy || !isOnline} onClick={() => onDecline(request)}>
                {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}Decline
              </Button>
              <Button size="sm" className="gap-1.5" disabled={isBusy || !isOnline} onClick={() => onApprove(request)}>
                {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}Approve
              </Button>
            </>
          ) : null}
          {canCancel ? (
            <Button variant="outline" size="sm" disabled={isBusy || !isOnline} onClick={() => onCancel(request)}>Cancel request</Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function MealOffRequests({
  activeCycleId, members, profile, canOperateMeals, open: controlledOpen, onOpenChange, hideTrigger = false,
}: MealOffRequestsProps) {
  const { requests: allRequests, loading, error: requestsError } = useMealOffRequests();
  const { timezone } = useMessSettings();
  const { isOnline } = useNetworkStatus();
  const [internalOpen, setInternalOpen] = useState(false);
  const dialogOpen = controlledOpen ?? internalOpen;
  const setDialogOpen = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };
  const requests = useMemo(
    () => allRequests.filter((request) => request.cycle_id === activeCycleId),
    [allRequests, activeCycleId],
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [declineTarget, setDeclineTarget] = useState<MealOffRequest | null>(null);
  const [todayKey, setTodayKey] = useState(() => getDateKeyInTimeZone(new Date(), timezone));
  const earliestDate = todayKey;
  const [startDate, setStartDate] = useState(earliestDate);
  const [endDate, setEndDate] = useState(earliestDate);
  const [mealPeriod, setMealPeriod] = useState<MealPeriod>('all_day');
  const [note, setNote] = useState('');

  const linkedMember = useMemo(
    () => members.find((member) => member.profileId === profile.id),
    [members, profile.id],
  );
  const memberNames = useMemo(() => new Map(members.map((member) => [member.id, member.name])), [members]);

  useEffect(() => {
    if (requestsError) toast.error('Could not load meal-off requests', { description: requestsError });
  }, [requestsError]);

  useEffect(() => {
    const refreshToday = () => setTodayKey(getDateKeyInTimeZone(new Date(), timezone));
    refreshToday();
    const interval = window.setInterval(refreshToday, 60_000);
    return () => window.clearInterval(interval);
  }, [timezone]);

  const resetForm = () => {
    setStartDate(earliestDate);
    setEndDate(earliestDate);
    setMealPeriod('all_day');
    setNote('');
  };

  const submitRequest = async () => {
    if (!isOnline) return;
    if (!linkedMember || !profile.mess_id) return;
    if (endDate < startDate) {
      toast.error('Choose a valid date range', { description: 'The end date cannot be before the start date.' });
      return;
    }

    const hasOverlap = requests.some((request) =>
      ['pending', 'approved'].includes(request.status)
      && (request.meal_period === mealPeriod || request.meal_period === 'all_day' || mealPeriod === 'all_day')
      && request.start_date <= endDate
      && request.end_date >= startDate,
    );
    if (hasOverlap) {
      toast.error('You already have an overlapping request', {
        description: 'Review or cancel the existing request before submitting another one for those meals.',
      });
      return;
    }

    setBusyId('new');
    const { data: inserted, error } = await supabase.from('meal_off_requests').insert({
      mess_id: profile.mess_id,
      cycle_id: activeCycleId,
      member_id: linkedMember.id,
      requested_by_profile_id: profile.id,
      start_date: startDate,
      end_date: endDate,
      meal_period: mealPeriod,
      note: note.trim() || null,
    }).select().single();
    setBusyId(null);

    if (error) {
      toast.error('Could not send your request', { description: error.message });
      return;
    }

    toast.success('Request sent', { description: 'Your manager or coordinator can now review it.' });
    if (inserted?.id) void triggerMealOffSubmitPush({ requestId: inserted.id });
    setDialogOpen(false);
    resetForm();
  };

  const reviewRequest = async (request: MealOffRequest, status: 'approved' | 'declined') => {
    if (!isOnline) return;
    setBusyId(request.id);
    const { error } = await supabase
      .from('meal_off_requests')
      .update({ status, reviewed_by_profile_id: profile.id, reviewed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq('id', request.id);
    setBusyId(null);

    if (error) {
      toast.error(`Could not ${status === 'approved' ? 'approve' : 'decline'} request`, { description: error.message });
      return;
    }
    toast.success(status === 'approved' ? 'Meal-off request approved' : 'Meal-off request declined');
    void triggerMealOffDecisionPush({ requestId: request.id });
  };

  const cancelRequest = async (request: MealOffRequest) => {
    if (!isOnline) return;
    setBusyId(request.id);
    const { error } = await supabase
      .from('meal_off_requests')
      .update({ status: 'cancelled', updated_at: new Date().toISOString() })
      .eq('id', request.id);
    setBusyId(null);

    if (error) {
      toast.error('Could not cancel request', { description: error.message });
      return;
    }
    toast.success('Request cancelled');
  };

  const visibleRequests = canOperateMeals
    ? requests
    : requests.filter((request) => request.requested_by_profile_id === profile.id);
  const currentRequests = visibleRequests.filter(
    (request) => ['pending', 'approved'].includes(request.status) && request.end_date >= todayKey,
  );
  const pendingRequests = visibleRequests.filter(
    (request) => request.status === 'pending' && request.end_date >= todayKey,
  );
  const approvedRequests = currentRequests.filter((request) => request.status === 'approved');
  const declinedRequests = visibleRequests.filter((request) => request.status === 'declined' && request.end_date >= todayKey);

  if (!canOperateMeals && !linkedMember) return null;

  const offlineNotice = !isOnline ? (
    <p role="status" className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning">
      Meal-off requests need a connection to send, cancel, approve, or decline. Reconnect before saving.
    </p>
  ) : null;

  return (
    <div className="contents">
      {canOperateMeals ? (
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          {!hideTrigger ? (
            <DialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="ml-auto gap-1.5 shrink-0"
                aria-label={`Review meal-off requests${pendingRequests.length ? `, ${pendingRequests.length} pending` : ''}`}
              >
                <ClipboardList className="h-4 w-4" />
                <span className="hidden sm:inline">Review</span>
                {pendingRequests.length ? (
                  <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-primary">
                    {pendingRequests.length}
                  </span>
                ) : null}
              </Button>
            </DialogTrigger>
          ) : null}
          <DialogContent size="lg">
            <DialogHeader>
              <DialogTitle>Meal-off requests</DialogTitle>
              <DialogDescription>Review upcoming absences before planning meals for this cycle.</DialogDescription>
            </DialogHeader>
            {offlineNotice}
            <div className="max-h-[min(60vh,520px)] space-y-4 overflow-y-auto pr-1">
              <RequestSection title="Pending review" count={pendingRequests.length} empty="No requests need review." icon={<ClipboardList className="h-3.5 w-3.5" />}>
                {pendingRequests.map((request) => (
                  <RequestRow key={request.id} request={request} memberName={memberNames.get(request.member_id)} isStaff isOnline={isOnline} busyId={busyId}
                    onApprove={(item) => void reviewRequest(item, 'approved')}
                    onDecline={setDeclineTarget}
                    onCancel={(item) => void cancelRequest(item)} />
                ))}
              </RequestSection>
              {approvedRequests.length ? (
                <RequestSection title="Approved" count={approvedRequests.length} empty="" icon={<Check className="h-3.5 w-3.5" />}>
                  {approvedRequests.map((request) => (
                    <RequestRow key={request.id} request={request} memberName={memberNames.get(request.member_id)} isStaff isOnline={isOnline} busyId={busyId}
                      onApprove={() => undefined} onDecline={() => undefined} onCancel={() => undefined} />
                  ))}
                </RequestSection>
              ) : null}
              {declinedRequests.length ? (
                <RequestSection title="Declined" count={declinedRequests.length} empty="" icon={<X className="h-3.5 w-3.5" />}>
                  {declinedRequests.map((request) => (
                    <RequestRow key={request.id} request={request} memberName={memberNames.get(request.member_id)} isStaff isOnline={isOnline} busyId={busyId}
                      onApprove={() => undefined} onDecline={() => undefined} onCancel={() => undefined} />
                  ))}
                </RequestSection>
              ) : null}
            </div>
          </DialogContent>
        </Dialog>
      ) : (
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          {!hideTrigger ? (
            <DialogTrigger asChild>
              <Button size="sm" className="ml-auto gap-1.5 shrink-0 shadow-sm">
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Request meal off</span>
                <span className="sm:hidden">Request off</span>
              </Button>
            </DialogTrigger>
          ) : null}
          <DialogContent size="lg">
            <DialogHeader>
              <DialogTitle>Request a meal off</DialogTitle>
              <DialogDescription>Choose today or a future date. Your request won’t change meals already logged.</DialogDescription>
            </DialogHeader>
            {offlineNotice}
            <div className="grid gap-4 py-1">
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="meal-off-start">From</Label>
                  <Input id="meal-off-start" type="date" min={earliestDate} value={startDate}
                    onChange={(event) => { setStartDate(event.target.value); if (endDate < event.target.value) setEndDate(event.target.value); }} />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="meal-off-end">Until</Label>
                  <Input id="meal-off-end" type="date" min={startDate || earliestDate} value={endDate}
                    onChange={(event) => setEndDate(event.target.value)} />
                </div>
              </div>
              <div className="grid gap-2">
                <Label>Which meals?</Label>
                <div className="grid grid-cols-3 gap-2">
                  {periodOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={mealPeriod === option.value}
                      onClick={() => setMealPeriod(option.value)}
                      className={cn(
                        'rounded-xl border px-2 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        mealPeriod === option.value
                          ? 'border-primary bg-primary/10 shadow-sm'
                          : 'bg-card hover:bg-accent/50',
                      )}
                    >
                      <span className="block text-sm font-semibold">{option.label}</span>
                      <span className="mt-1 block text-xs leading-4 text-muted-foreground">{option.helper}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="meal-off-note">
                  Note <span className="font-normal text-muted-foreground">(optional)</span>
                  <span className="float-right font-normal tabular-nums text-muted-foreground">{note.length}/240</span>
                </Label>
                <Textarea id="meal-off-note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={240}
                  placeholder="Travelling, family plans, or anything helpful for the team"
                  className="min-h-[82px] resize-none" />
              </div>
              {currentRequests.length ? (
                <div className="space-y-2 border-t pt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Your active requests</p>
                  {currentRequests.map((request) => (
                    <RequestRow key={request.id} request={request} isStaff={false} isOnline={isOnline} busyId={busyId}
                      onApprove={() => undefined} onDecline={() => undefined}
                      onCancel={(item) => void cancelRequest(item)} />
                  ))}
                </div>
              ) : null}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button
                className="gap-1.5"
                disabled={busyId === 'new' || !isOnline || !linkedMember || !profile.mess_id}
                onClick={() => void submitRequest()}
              >
                {busyId === 'new' ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquareText className="h-4 w-4" />}
                Send request
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {!loading && currentRequests.length ? (
        <div className="basis-full rounded-xl border border-primary/15 bg-primary/[0.045] px-3.5 py-2.5 sm:px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <UtensilsCrossed className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-foreground">
                {canOperateMeals ? 'Upcoming meal-off schedule' : 'Your meal-off requests'}
              </p>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                {currentRequests.slice(0, 3).map((request) => (
                  <span key={request.id} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    {canOperateMeals ? <span className="font-medium text-foreground">{memberNames.get(request.member_id) ?? 'Member'}:</span> : null}
                    {periodLabel(request.meal_period)} · {requestDates(request)}
                    <StatusPill status={request.status} />
                  </span>
                ))}
                {currentRequests.length > 3 ? <span className="text-xs text-muted-foreground">+{currentRequests.length - 3} more</span> : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <AlertDialog open={!!declineTarget} onOpenChange={(open) => !open && setDeclineTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Decline this request?</AlertDialogTitle>
            <AlertDialogDescription>
              {declineTarget?.member_id ? memberNames.get(declineTarget.member_id) ?? 'This member' : 'This member'}
              ’s request will be marked declined and the member will be notified.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (declineTarget) void reviewRequest(declineTarget, 'declined'); }}
            >
              Decline request
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function RequestSection({
  title, count, empty, icon, children,
}: {
  title: string;
  count: number;
  empty: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">{icon}</span>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
        <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground">{count}</span>
      </div>
      {count ? children : (
        <p className="rounded-xl border border-dashed px-4 py-5 text-center text-sm text-muted-foreground">{empty}</p>
      )}
    </section>
  );
}
