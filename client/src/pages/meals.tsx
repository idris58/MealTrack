/** Meals page orchestrator: state, permissions and composition. */

import { useEffect, useMemo, useState } from 'react';
import { eachDayOfInterval, format, max, parseISO, startOfDay } from 'date-fns';
import { toast } from 'sonner';

import {
  useMealActions, useMealCycles, useMealMembers, useMealOffRequests, useMealRows, useMealStatus, useMessSettings,
} from '@/lib/meal-context';
import { getDateKeyInTimeZone } from '@/lib/date-utils';
import { formatMealCount } from '@/lib/display-format';
import { useAuth } from '@/lib/auth-context';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TooltipProvider } from '@/components/ui/tooltip';
import { SyncBadge } from '@/components/sync-badge';
import { MealCountEditor } from '@/components/meal-count-editor';
import { MealLogTable } from '@/components/meal-log-table';
import { MealOffRequests } from '@/components/meal-off-requests';

import { MealPageHeader } from '@/components/meals/meal-page-header';
import { MealStatsBar } from '@/components/meals/meal-stats-bar';
import {
  MealsNotice, MealsSkeleton, NoCycleState, NoLogsState, NoMembersState,
} from '@/components/meals/meal-states';
import { sumMeals } from '@/components/meals/meal-types';

export default function Meals() {
  const { members } = useMealMembers();
  const { mealLogs } = useMealRows();
  const { activeCycle } = useMealCycles();
  const { initialLoading, dataError } = useMealStatus();
  const { requests } = useMealOffRequests();
  const { retryLoadData } = useMealActions();
  const { canOperateMeals, profile } = useAuth();
  const { timezone } = useMessSettings();
  const isMember = profile?.role === 'member';

  const [openMeal, setOpenMeal] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [offOpen, setOffOpen] = useState(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get('action') !== 'add') return;

    url.searchParams.delete('action');
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);

    if (!canOperateMeals) {
      toast.error('Your account cannot log meals.');
      return;
    }
    if (!activeCycle || members.length === 0) {
      toast.error('An active cycle with members is required to log meals.');
      return;
    }
    setSelectedDate(undefined);
    setOpenMeal(true);
  }, [activeCycle, canOperateMeals, members.length]);

  const todayKey = getDateKeyInTimeZone(new Date(), timezone);
  const todayTotalMeals = useMemo(() => sumMeals(mealLogs, todayKey), [mealLogs, todayKey]);
  const cycleTotalMeals = useMemo(() => sumMeals(mealLogs), [mealLogs]);
  const days = useMemo(() => {
    const today = startOfDay(parseISO(todayKey));
    if (mealLogs.length === 0) return [today];

    const bounds = mealLogs.reduce(
      (range, log) => ({
        start: range.start === null || log.date < range.start ? log.date : range.start,
        end: range.end === null || log.date > range.end ? log.date : range.end,
      }),
      { start: null as string | null, end: null as string | null },
    );
    if (bounds.start === null || bounds.end === null) return [today];

    const start = startOfDay(parseISO(bounds.start));
    const end = max([startOfDay(parseISO(bounds.end)), today]);
    return eachDayOfInterval({ start, end }).reverse();
  }, [mealLogs, todayKey]);

  const pendingRequests = useMemo(() => {
    if (!activeCycle) return 0;
    return requests.filter((request) =>
      request.cycle_id === activeCycle.id
      && request.status === 'pending'
      && request.end_date >= todayKey,
    ).length;
  }, [activeCycle, requests, todayKey]);

  const canLogMeals = canOperateMeals && Boolean(activeCycle) && members.length > 0;
  const logDisabledReason = !activeCycle
    ? 'Start an active cycle before logging meals.'
    : members.length === 0
      ? 'Add members to the mess roster before logging meals.'
      : undefined;

  const openEditorForDate = (day: Date) => {
    setSelectedDate(day);
    setOpenMeal(true);
  };

  return (
    <TooltipProvider>
    <div className="flex h-full flex-col space-y-6 pb-10">
      <MealPageHeader
        canOperateMeals={canOperateMeals}
        canLogMeals={canLogMeals}
        canReviewRequests={canOperateMeals && Boolean(activeCycle)}
        canRequestOff={Boolean(activeCycle) && members.some((member) => member.profileId === profile?.id)}
        logDisabledReason={logDisabledReason}
        pendingRequests={pendingRequests}
        onLogMeals={() => { setSelectedDate(undefined); setOpenMeal(true); }}
        onRequestOff={() => setOffOpen(true)}
        onReviewRequests={() => setOffOpen(true)}
      />

      {dataError ? (
        <MealsNotice message={dataError} onRetry={() => retryLoadData()} />
      ) : null}

      {activeCycle && members.length > 0 && mealLogs.length > 0 ? (
        <MealStatsBar todayTotal={todayTotalMeals} cycleTotal={cycleTotalMeals} />
      ) : null}

      {activeCycle && profile ? (
        <MealOffRequests
          activeCycleId={activeCycle.id}
          members={members}
          profile={profile}
          canOperateMeals={canOperateMeals}
          open={offOpen}
          onOpenChange={setOffOpen}
          hideTrigger
        />
      ) : null}

      {initialLoading ? (
        <MealsSkeleton />
      ) : !activeCycle ? (
        <NoCycleState isMember={isMember} />
      ) : members.length === 0 ? (
        <NoMembersState isMember={isMember} />
      ) : mealLogs.length === 0 ? (
        <NoLogsState canLog={canOperateMeals} onLog={() => setOpenMeal(true)} />
      ) : (
        <MealLogTable
          members={members}
          mealLogs={mealLogs}
          days={days}
          onDayClick={canOperateMeals ? openEditorForDate : undefined}
          renderLog={(log) => (
            <>
              <span>{formatMealCount(log.count)}</span>
              <SyncBadge itemId={log.id!} compact className="px-1 py-0" />
            </>
          )}
        />
      )}

      <Dialog
        open={openMeal}
        onOpenChange={(open) => {
          setOpenMeal(open);
          if (!open) setSelectedDate(undefined);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {selectedDate ? `Edit meals for ${format(selectedDate, 'PPP')}` : 'Log meals by date'}
            </DialogTitle>
            <DialogDescription>Record meal counts for each member on the selected date.</DialogDescription>
          </DialogHeader>
          <MealCountEditor
            members={members}
            mealLogs={mealLogs}
            initialDate={selectedDate}
            cycleId={activeCycle?.id}
            onClose={() => { setOpenMeal(false); setSelectedDate(undefined); }}
          />
        </DialogContent>
      </Dialog>
    </div>
    </TooltipProvider>
  );
}
