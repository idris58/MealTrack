/**
 * Meals hero header with a single, role-aware action cluster.
 */

import { ClipboardList, Plus, Utensils, UtensilsCrossed } from 'lucide-react';

import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export function MealPageHeader({
  canOperateMeals,
  canLogMeals,
  canReviewRequests,
  canRequestOff,
  logDisabledReason,
  pendingRequests,
  onLogMeals,
  onRequestOff,
  onReviewRequests,
}: {
  canOperateMeals: boolean;
  canLogMeals: boolean;
  canReviewRequests: boolean;
  canRequestOff: boolean;
  logDisabledReason?: string;
  pendingRequests: number;
  onLogMeals: () => void;
  onRequestOff: () => void;
  onReviewRequests: () => void;
}) {
  const logButton = (
    <Button
      type="button"
      size="sm"
      className="h-9 gap-1.5 shrink-0 shadow-sm sm:h-9"
      onClick={onLogMeals}
      disabled={!canOperateMeals || !canLogMeals}
    >
      <Utensils className="h-4 w-4" />
      <span className="hidden sm:inline">Log </span>Meals
    </Button>
  );

  return (
    <PageHeader
      icon={UtensilsCrossed}
      title="Meal Logs"
      description="Log daily meals and follow consumption across the active cycle."
    >
      <div className="flex shrink-0 items-center gap-2">
        {canOperateMeals ? (
          <>
            {logDisabledReason ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span tabIndex={0} className="inline-flex">{logButton}</span>
                </TooltipTrigger>
                <TooltipContent>{logDisabledReason}</TooltipContent>
              </Tooltip>
            ) : logButton}

            {canReviewRequests ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 shrink-0 shadow-sm sm:h-9"
                onClick={onReviewRequests}
                aria-label={`Review meal-off requests${pendingRequests ? `, ${pendingRequests} pending` : ''}`}
              >
                <ClipboardList className="h-4 w-4" />
                <span className="hidden sm:inline">Review</span>
                {pendingRequests > 0 ? <PendingPill count={pendingRequests} /> : null}
              </Button>
            ) : null}
          </>
        ) : canRequestOff ? (
          <Button
            type="button"
            size="sm"
            className="h-9 gap-1.5 shrink-0 shadow-sm sm:h-9"
            onClick={onRequestOff}
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Request meal off</span>
            <span className="sm:hidden">Request off</span>
          </Button>
        ) : null}
      </div>
    </PageHeader>
  );
}

export function PendingPill({ count, className }: { count: number; className?: string }) {
  return (
    <span className={cn('rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-primary', className)}>
      {count}
    </span>
  );
}
