/**
 * Refined compact table view for the manager Members roster.
 */

import { useState } from 'react';
import {
  ArrowUpDown, Link2, Link2Off, MoreHorizontal, Pencil, ShieldCheck, Trash2, Wallet,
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
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { RoleBadge } from '@/components/role-badge';
import { SyncBadge } from '@/components/sync-badge';
import { formatCurrency, formatMealCount } from '@/lib/display-format';
import { cn, getInitials } from '@/lib/utils';
import type { Member } from '@/lib/meal-context';
import { formatBalance, type LinkedProfile, type MemberRole, type MemberSort, type MemberStatsSnapshot } from './manager-members-types';

interface MemberTableProps {
  members: Member[];
  getMemberStats: (memberId: string) => MemberStatsSnapshot;
  profiles: LinkedProfile[];
  sort: MemberSort;
  onSortChange: (sort: MemberSort) => void;
  canManageMembers: boolean;
  canManageDeposits: boolean;
  canManageRoles: boolean;
  depositDisabled: boolean;
  onDeposit?: (member: Member) => void;
  onRename?: (member: Member) => void;
  onDelete?: (member: Member) => void;
  onCoordinatorAction?: (member: Member) => void;
  coordinatorLabel?: (role: MemberRole) => string;
  onClaim?: (member: Member) => void;
  claimDisabledId?: string | null;
  deletingMemberId?: string | null;
}

function SortableHead({
  label, sortValue, sort, onSortChange, align = 'right',
}: {
  label: string;
  sortValue: MemberSort;
  sort: MemberSort;
  onSortChange: (sort: MemberSort) => void;
  align?: 'left' | 'right';
}) {
  const active = sort === sortValue;
  return (
    <TableHead className={cn('sticky top-0 z-10 bg-muted', align === 'right' && 'text-right')}>
      <button
        type="button"
        onClick={() => onSortChange(sortValue)}
        aria-label={`Sort by ${label}`}
        aria-pressed={active}
        className={cn(
          'inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
          active && 'text-emerald-600 dark:text-emerald-400',
        )}
      >
        {label}
        <ArrowUpDown className={cn('h-3 w-3', active ? 'opacity-100' : 'opacity-40')} />
      </button>
    </TableHead>
  );
}

export function MemberTable({
  members, getMemberStats, profiles, sort, onSortChange, canManageMembers, canManageDeposits,
  canManageRoles, depositDisabled, onDeposit, onRename, onDelete, onCoordinatorAction,
  coordinatorLabel, onClaim, claimDisabledId, deletingMemberId,
}: MemberTableProps) {
  const [confirmMember, setConfirmMember] = useState<Member | null>(null);
  const roleFor = (member: Member) => profiles.find((profile) => profile.id === member.profileId)?.role;

  return (
    <>
      <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="overflow-x-auto">
          <Table className="min-w-[900px]">
            <TableHeader className="bg-muted">
              <TableRow className="hover:bg-transparent">
                <SortableHead label="Member" sortValue="name" sort={sort} onSortChange={onSortChange} align="left" />
                <SortableHead label="Deposit" sortValue="deposit" sort={sort} onSortChange={onSortChange} />
                <SortableHead label="Meals" sortValue="meals" sort={sort} onSortChange={onSortChange} />
                <TableHead className="sticky top-0 z-10 bg-muted text-right">Meal cost</TableHead>
                <TableHead className="sticky top-0 z-10 bg-muted text-right">Utility share</TableHead>
                <SortableHead label="Net balance" sortValue="balance" sort={sort} onSortChange={onSortChange} />
                <TableHead className="sticky top-0 z-10 bg-muted text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => {
                const stats = getMemberStats(member.id);
                const role = roleFor(member);
                const balance = formatBalance(stats.balance);
                const coordinatorAllowed = canManageRoles && role && role !== 'manager';
                return (
                  <TableRow key={member.id} className="group h-16 transition-colors hover:bg-muted/40 focus-within:bg-muted/40">
                    <TableCell className="px-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="relative shrink-0">
                          <Avatar className="h-9 w-9 ring-2 ring-background">
                            <AvatarFallback className="bg-primary/10 font-heading text-xs font-semibold text-primary">
                              {member.avatar || getInitials(member.name || '?')}
                            </AvatarFallback>
                          </Avatar>
                          <span
                            className={cn(
                              'absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card',
                              member.profileId ? 'bg-emerald-500' : 'bg-muted-foreground/40',
                            )}
                            aria-hidden="true"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-medium text-foreground">{member.name}</span>
                            {role && role !== 'member' ? (
                              <RoleBadge role={role} showIcon={false} className="px-1.5 py-0 text-[10px]" />
                            ) : null}
                          </div>
                          <span className={cn(
                            'mt-0.5 inline-flex items-center gap-1 text-[11px]',
                            member.profileId ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground',
                          )}>
                            {member.profileId ? <Link2 className="h-3 w-3" /> : <Link2Off className="h-3 w-3" />}
                            {member.profileId ? 'Linked' : 'Unlinked'}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 text-right font-heading text-sm font-semibold tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        {formatCurrency(member.deposit)}
                        <SyncBadge show={member.hasPendingDeposit} className="px-1 py-0 [&>span:last-child]:hidden" />
                      </span>
                    </TableCell>
                    <TableCell className="px-4 text-right font-heading text-sm tabular-nums">{formatMealCount(member.mealsEaten)}</TableCell>
                    <TableCell className="px-4 text-right font-heading text-sm tabular-nums text-muted-foreground">{formatCurrency(stats.mealCost)}</TableCell>
                    <TableCell className="px-4 text-right font-heading text-sm tabular-nums text-muted-foreground">{formatCurrency(stats.utilityCost)}</TableCell>
                    <TableCell className={cn(
                      'px-4 text-right font-heading text-sm font-semibold tabular-nums',
                      balance.tone === 'positive' && 'text-emerald-600 dark:text-emerald-400',
                      balance.tone === 'negative' && 'text-red-600 dark:text-red-400',
                      balance.tone === 'neutral' && 'text-foreground',
                    )}>
                      {balance.text}
                    </TableCell>
                    <TableCell className="px-3 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" aria-label={`Actions for ${member.name}`}>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="min-w-48">
                          {onClaim && !member.profileId ? (
                            <DropdownMenuItem onSelect={() => onClaim(member)} disabled={claimDisabledId === member.id}>
                              <Link2 className="h-4 w-4" />{claimDisabledId === member.id ? 'Linking…' : "That's me"}
                            </DropdownMenuItem>
                          ) : null}
                          {canManageMembers && onRename ? (
                            <DropdownMenuItem onSelect={() => onRename(member)}><Pencil className="h-4 w-4" />Rename</DropdownMenuItem>
                          ) : null}
                          {canManageDeposits && onDeposit ? (
                            <DropdownMenuItem onSelect={() => onDeposit(member)} disabled={depositDisabled}>
                              <Wallet className="h-4 w-4" />{depositDisabled ? 'Deposit (needs a cycle)' : 'Deposit'}
                            </DropdownMenuItem>
                          ) : null}
                          {coordinatorAllowed && onCoordinatorAction ? (
                            <DropdownMenuItem onSelect={() => onCoordinatorAction(member)}>
                              <ShieldCheck className="h-4 w-4" />{coordinatorLabel?.(role)}
                            </DropdownMenuItem>
                          ) : null}
                          {canManageMembers && onDelete ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                disabled={deletingMemberId === member.id}
                                onSelect={() => setConfirmMember(member)}
                              >
                                <Trash2 className="h-4 w-4" />Delete member
                              </DropdownMenuItem>
                            </>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      <AlertDialog open={!!confirmMember} onOpenChange={(open) => !open && setConfirmMember(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this member?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmMember?.name} will be removed from the active roster. Existing meal and deposit history is preserved, and you can undo during the countdown.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (confirmMember) onDelete?.(confirmMember); }}
            >
              Delete member
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
