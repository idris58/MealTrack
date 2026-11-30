/**
 * Hero header, summary chips and the split "Manage member" action group.
 */

import { Archive, ChevronDown, Clipboard, Link2, Plus, Send, ShieldCheck, Users, Wallet } from 'lucide-react';

import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { formatBalance } from './manager-members-types';

export interface MembersSummary {
  total: number;
  linked: number;
  coordinators: number;
  netBalance: number;
}

export function MembersHeader({
  summary, canManageMembers, archivedCount, onAdd, onInvite, onArchived, onManageInvites,
}: {
  summary: MembersSummary;
  canManageMembers: boolean;
  archivedCount: number;
  onAdd: () => void;
  onInvite: () => void;
  onArchived: () => void;
  onManageInvites: () => void;
}) {
  return (
    <>
      <PageHeader icon={Users} title="Members" description="Manage mess members, roles, and cycle deposits.">
        {canManageMembers ? (
          <div className="flex shrink-0 items-stretch overflow-hidden rounded-lg border border-primary-border shadow-sm shadow-primary/10">
            <Button
              type="button"
              size="sm"
              className="h-9 gap-1.5 rounded-none border-0 px-3 font-semibold shadow-none hover:shadow-none"
              onClick={onAdd}
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add </span>Member
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  size="sm"
                  className="h-9 w-8 rounded-none border-0 border-l border-primary-border/60 px-0 shadow-none hover:shadow-none"
                  aria-label="More member actions"
                >
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-56">
                <DropdownMenuItem onSelect={onInvite}>
                  <Send className="h-4 w-4" />Invite Member
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onAdd}>
                  <Plus className="h-4 w-4" />Add Offline Member
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={onArchived} disabled={archivedCount === 0}>
                  <Archive className="h-4 w-4" />
                  <span className="flex-1">Archived Members</span>
                  {archivedCount > 0 ? (
                    <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground">
                      {archivedCount}
                    </span>
                  ) : null}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onManageInvites}>
                  <Clipboard className="h-4 w-4" />Manage Invite Links
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : null}
      </PageHeader>

      <MembersStatsBar summary={summary} />
    </>
  );
}

function MembersStatsBar({ summary }: { summary: MembersSummary }) {
  const netBalance = formatBalance(summary.netBalance);
  const items = [
    { label: 'Total members', value: String(summary.total), icon: Users, tone: 'text-primary bg-primary/10' },
    { label: 'Linked accounts', value: String(summary.linked), icon: Link2, tone: 'text-emerald-600 bg-emerald-500/10 dark:text-emerald-400' },
    { label: 'Coordinators', value: String(summary.coordinators), icon: ShieldCheck, tone: 'text-sky-600 bg-sky-500/10 dark:text-sky-400' },
  ] as const;

  return (
    <section aria-label="Members summary" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.label} className="flex items-center gap-3 rounded-xl border bg-card p-3 shadow-sm sm:p-4">
            <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', item.tone)}>
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{item.label}</p>
              <p className="mt-0.5 font-heading text-xl font-semibold leading-none tabular-nums">{item.value}</p>
            </div>
          </div>
        );
      })}
      <div className="col-span-2 flex items-center gap-3 rounded-xl border bg-card p-3 shadow-sm sm:col-span-1 sm:p-4">
        <span className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
          netBalance.tone === 'positive' && 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
          netBalance.tone === 'negative' && 'bg-red-500/10 text-red-600 dark:text-red-400',
          netBalance.tone === 'neutral' && 'bg-muted text-muted-foreground',
        )}>
          <Wallet className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Net balance</p>
          <p className={cn(
            'mt-0.5 font-heading text-xl font-semibold leading-none tabular-nums',
            netBalance.tone === 'positive' && 'text-emerald-600 dark:text-emerald-400',
            netBalance.tone === 'negative' && 'text-red-600 dark:text-red-400',
            netBalance.tone === 'neutral' && 'text-foreground',
          )}>
            {netBalance.text}
          </p>
        </div>
      </div>
    </section>
  );
}
