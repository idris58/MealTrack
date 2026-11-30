/**
 * Premium profile card for a single mess member (grid view).
 */

import { useState, type CSSProperties } from 'react';
import {
  ArrowDown, ArrowUp, Link2, Link2Off, MoreHorizontal, Pencil, ShieldCheck,
  Trash2, Wallet,
} from 'lucide-react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { RoleBadge } from '@/components/role-badge';
import { SyncBadge } from '@/components/sync-badge';
import { formatCurrency, formatMealCount } from '@/lib/display-format';
import { cn, getInitials } from '@/lib/utils';
import type { Member } from '@/lib/meal-context';
import { formatBalance, type MemberRole, type MemberStatsSnapshot } from './manager-members-types';

export type MemberMoveDirection = 'up' | 'down';

export interface MemberCardProps {
  member: Member;
  stats: MemberStatsSnapshot;
  isLinked?: boolean;
  role?: MemberRole;
  deletingMemberId?: string | null;
  onDeposit?: () => void;
  onDelete?: () => void;
  onRename?: () => void;
  onCoordinatorAction?: () => void;
  coordinatorLabel?: string;
  depositDisabled?: boolean;
  onClaim?: () => void;
  claimDisabled?: boolean;
  dragHandleProps?: any;
  isDragging?: boolean;
  onMove?: (direction: MemberMoveDirection) => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  index?: number;
}

function Stat({ label, value, trailing }: { label: string; value: string; trailing?: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="mt-1 flex items-center gap-1.5">
        <span className="truncate font-heading text-sm font-semibold tabular-nums text-foreground">{value}</span>
        {trailing}
      </div>
    </div>
  );
}

export function MemberCard({
  member, stats, isLinked = false, role, deletingMemberId, onDeposit, onDelete, onRename,
  onCoordinatorAction, coordinatorLabel, depositDisabled, onClaim, claimDisabled,
  dragHandleProps, isDragging, onMove, canMoveUp, canMoveDown, index = 0,
}: MemberCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const balance = formatBalance(stats.balance);
  const hasMenu = Boolean(onRename || onDeposit || onCoordinatorAction || onDelete || onMove);

  const depositButton = onDeposit ? (
    depositDisabled ? (
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={0} className="inline-flex min-w-0 flex-1">
            <Button variant="default" className="w-full gap-2" disabled>
              <Wallet className="h-4 w-4" />Deposit
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent>Start a cycle first to record this member&apos;s deposits.</TooltipContent>
      </Tooltip>
    ) : (
      <Button type="button" variant="default" className="min-w-0 flex-1 gap-2 shadow-sm shadow-primary/20" onClick={onDeposit}>
        <Wallet className="h-4 w-4" />Deposit
      </Button>
    )
  ) : null;

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-sm',
        'transition-[transform,box-shadow,border-color] duration-200 ease-out',
        'hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lg hover:shadow-slate-900/5',
        'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300 motion-reduce:animate-none',
        isDragging && 'border-primary/50 shadow-2xl shadow-primary/20 ring-2 ring-primary/30',
      )}
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` } as CSSProperties}
      aria-label={`${member.name} member card`}
    >
      <div className="h-0.5 w-full shrink-0 bg-gradient-to-r from-primary/70 via-primary/20 to-transparent" />

      {/* Header */}
      <div className="flex items-start gap-2.5 border-b bg-gradient-to-br from-muted/50 via-muted/20 to-transparent p-4">
        {dragHandleProps ? (
          <button
            type="button"
            className="-ml-1.5 mt-0.5 touch-none cursor-grab rounded-md p-1.5 text-muted-foreground/70 transition-colors hover:bg-background hover:text-foreground active:cursor-grabbing"
            aria-label={`Drag to reorder ${member.name}`}
            {...dragHandleProps}
          >
            <GripDots />
          </button>
        ) : null}

        <div className="relative shrink-0">
          <Avatar className="h-11 w-11 ring-2 ring-background shadow-sm">
            <AvatarFallback className="bg-primary/10 font-heading text-sm font-semibold text-primary">
              {member.avatar || getInitials(member.name || '?')}
            </AvatarFallback>
          </Avatar>
          <span
            className={cn(
              'absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card',
              isLinked ? 'bg-emerald-500' : 'bg-muted-foreground/40',
            )}
            title={isLinked ? 'Linked to an account' : 'Not linked yet'}
            aria-hidden="true"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <h3 className="truncate font-heading text-[15px] font-semibold leading-tight text-foreground">{member.name}</h3>
            {role && role !== 'member' ? (
              <RoleBadge role={role} showIcon={false} className="px-1.5 py-0 text-[10px] font-semibold" />
            ) : null}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium',
                isLinked
                  ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'border-border bg-background text-muted-foreground',
              )}
            >
              {isLinked ? <Link2 className="h-3 w-3" /> : <Link2Off className="h-3 w-3" />}
              {isLinked ? 'Linked' : 'Unlinked'}
            </span>
          </div>
        </div>

        {hasMenu ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="-mr-1 -mt-1 h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
                aria-label={`Actions for ${member.name}`}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              {onRename ? (
                <DropdownMenuItem onSelect={onRename}>
                  <Pencil className="h-4 w-4" />Rename
                </DropdownMenuItem>
              ) : null}
              {onDeposit ? (
                <DropdownMenuItem onSelect={onDeposit} disabled={depositDisabled}>
                  <Wallet className="h-4 w-4" />Deposit
                </DropdownMenuItem>
              ) : null}
              {onCoordinatorAction ? (
                <DropdownMenuItem onSelect={onCoordinatorAction}>
                  <ShieldCheck className="h-4 w-4" />{coordinatorLabel ?? 'Toggle coordinator'}
                </DropdownMenuItem>
              ) : null}
              {onMove ? (
                <>
                  <DropdownMenuItem onSelect={() => onMove('up')} disabled={!canMoveUp}>
                    <ArrowUp className="h-4 w-4" />Move up
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => onMove('down')} disabled={!canMoveDown}>
                    <ArrowDown className="h-4 w-4" />Move down
                  </DropdownMenuItem>
                </>
              ) : null}
              {onDelete ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    disabled={deletingMemberId === member.id}
                    onSelect={() => setConfirmDelete(true)}
                  >
                    <Trash2 className="h-4 w-4" />Delete member
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Net balance</p>
          <p
            className={cn(
              'mt-1.5 font-heading text-[28px] font-semibold leading-none tabular-nums tracking-tight',
              balance.tone === 'positive' && 'text-emerald-600 dark:text-emerald-400',
              balance.tone === 'negative' && 'text-red-600 dark:text-red-400',
              balance.tone === 'neutral' && 'text-foreground',
            )}
          >
            {balance.text}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border bg-muted/20 px-3 py-3">
          <Stat label="Deposit" value={formatCurrency(member.deposit)} trailing={
            <SyncBadge show={member.hasPendingDeposit} className="px-1 py-0 [&>span:last-child]:hidden" />
          } />
          <Stat label="Meals eaten" value={formatMealCount(member.mealsEaten)} />
          <Stat label="Meal cost" value={formatCurrency(stats.mealCost)} />
          <Stat label="Utility share" value={formatCurrency(stats.utilityCost)} />
        </div>

        {depositButton || onClaim ? (
          <div className="mt-4 flex items-center gap-2">
            {onClaim ? (
              <Button type="button" variant="outline" className="min-w-0 flex-1 gap-2" onClick={onClaim} disabled={claimDisabled}>
                <Link2 className="h-4 w-4" />{claimDisabled ? 'Linking…' : "That's me"}
              </Button>
            ) : null}
            {depositButton}
          </div>
        ) : null}
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this member?</AlertDialogTitle>
            <AlertDialogDescription>
              {member.name} will be removed from the active mess roster. Existing meal and deposit history is preserved, and you can undo this during the countdown.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deletingMemberId === member.id}
              onClick={onDelete}
            >
              {deletingMemberId === member.id ? 'Deleting…' : 'Yes, Delete Member'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  );
}

/** Grip icon kept separate so the drag handle stays easy to swap. */
function GripDots() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="5.5" cy="3.5" r="1.25" fill="currentColor" />
      <circle cx="10.5" cy="3.5" r="1.25" fill="currentColor" />
      <circle cx="5.5" cy="8" r="1.25" fill="currentColor" />
      <circle cx="10.5" cy="8" r="1.25" fill="currentColor" />
      <circle cx="5.5" cy="12.5" r="1.25" fill="currentColor" />
      <circle cx="10.5" cy="12.5" r="1.25" fill="currentColor" />
    </svg>
  );
}
