import { format, parseISO } from 'date-fns';
import { Pencil, ShoppingBag, Zap } from 'lucide-react';
import type { ReactNode } from 'react';

import { SyncBadge } from '@/components/sync-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/display-format';
import { cn } from '@/lib/utils';

export type ExpenseRowData = {
  id: string;
  description: string;
  amount: number;
  type: 'meal' | 'utility';
  date: string;
  shoppedBy: string;
};

export function ExpenseRow({
  expense,
  variant = 'standard',
  shopperName,
  onEdit,
  showSyncBadge = false,
  formatAmount = formatCurrency,
}: {
  expense: ExpenseRowData;
  variant?: 'standard' | 'compact' | 'shared';
  shopperName?: string;
  onEdit?: () => void;
  showSyncBadge?: boolean;
  formatAmount?: (amount: number) => ReactNode;
}) {
  const isStandard = variant === 'standard';
  const isShared = variant === 'shared';
  const Icon = expense.type === 'meal' ? ShoppingBag : Zap;
  const iconTone = expense.type === 'meal'
    ? isShared ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400' : 'bg-emerald-100 text-emerald-600'
    : isShared ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' : 'bg-slate-100 text-slate-600';

  const editButton = onEdit ? (
    <Button type="button" variant="outline" size="icon" className={isStandard ? 'h-8 w-8' : undefined} onClick={onEdit} aria-label="Edit expense">
      <Pencil className={isStandard ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
    </Button>
  ) : null;

  return (
    <div className={cn(
      'flex items-center justify-between rounded-lg border bg-card',
      isStandard ? 'p-3.5 transition-shadow hover:shadow-sm sm:p-4' : 'p-4',
    )}>
      <div className={cn('flex min-w-0 items-center', isStandard ? 'gap-3 sm:gap-4' : 'gap-4')}>
        <div className={cn('shrink-0 rounded-full p-2', iconTone)}>
          <Icon className={isStandard ? 'h-4 w-4 sm:h-5 sm:w-5' : 'h-5 w-5'} />
        </div>
        <div className="min-w-0">
          <div className={isStandard ? 'flex items-center gap-2' : 'block'}>
            <p className={cn('font-medium', isStandard ? 'truncate text-sm sm:text-base' : 'truncate')}>
              {expense.description}
            </p>
            {showSyncBadge && <SyncBadge itemId={expense.id} />}
          </div>
          <p className={cn('text-xs text-muted-foreground', isStandard && 'flex flex-wrap items-center gap-1.5')}>
            {format(parseISO(expense.date), 'MMM d, yyyy')}
            {isStandard ? <span aria-hidden="true">{'\u2022'}</span> : <> {'\u2022'} </>}
            {isStandard ? <span className="max-w-48 truncate">Shopped by {shopperName ?? expense.shoppedBy}</span> : `Shopped by ${shopperName ?? expense.shoppedBy}`}
          </p>
        </div>
      </div>
      <div className={cn('flex shrink-0', isStandard ? 'items-center gap-2 sm:gap-3' : 'items-center gap-3')}>
        {isStandard && editButton}
        <div className="text-right">
          <p className={cn('font-heading font-bold', isStandard ? 'text-sm sm:text-base' : '')}>
            {formatAmount(expense.amount)}
          </p>
          <Badge variant="secondary" className={cn('text-xs uppercase', isStandard && 'tracking-wider')}>
            {isStandard ? expense.type === 'meal' ? 'Meal' : 'Utility' : expense.type}
          </Badge>
        </div>
        {!isStandard && editButton}
      </div>
    </div>
  );
}
