/**
 * Search, sort, view toggle and result meta for the Members roster.
 */

import { useEffect, useRef } from 'react';
import {
  ArrowDownAZ, Coins, GripVertical, Grid2X2, List, Search, UtensilsCrossed, Wallet, X,
  type LucideIcon,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput,
} from '@/components/ui/input-group';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { MemberSort } from './manager-members-types';

const SORT_OPTIONS: { value: MemberSort; label: string; icon: LucideIcon }[] = [
  { value: 'custom', label: 'Roster order', icon: GripVertical },
  { value: 'name', label: 'Name A–Z', icon: ArrowDownAZ },
  { value: 'balance', label: 'Owing first', icon: Wallet },
  { value: 'deposit', label: 'Highest deposit', icon: Coins },
  { value: 'meals', label: 'Most meals', icon: UtensilsCrossed },
];

export function MembersToolbar({
  search, onSearchChange, sort, onSortChange, compactView, onViewChange,
  resultCount, totalCount, hasFilters, onClearFilters,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  sort: MemberSort;
  onSortChange: (value: MemberSort) => void;
  compactView: boolean;
  onViewChange: (value: boolean) => void;
  resultCount: number;
  totalCount: number;
  hasFilters: boolean;
  onClearFilters: () => void;
}) {
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const editing = target instanceof HTMLInputElement
        || target instanceof HTMLTextAreaElement
        || target?.isContentEditable;
      if (editing) return;
      if (event.key === '/' || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k')) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleShortcut);
    return () => document.removeEventListener('keydown', handleShortcut);
  }, []);

  const activeSort = SORT_OPTIONS.find((option) => option.value === sort) ?? SORT_OPTIONS[0];
  const ActiveSortIcon = activeSort.icon;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1 sm:max-w-md">
          <InputGroup className="h-11 rounded-xl bg-card shadow-sm">
            <InputGroupAddon>
              <Search className="h-4 w-4" aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              ref={searchRef}
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search members by name…"
              aria-label="Search members"
              className="text-sm"
            />
            {search ? (
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-xs"
                  variant="ghost"
                  aria-label="Clear search"
                  onClick={() => { onSearchChange(''); searchRef.current?.focus(); }}
                >
                  <X className="h-3.5 w-3.5" />
                </InputGroupButton>
              </InputGroupAddon>
            ) : (
              <InputGroupAddon align="inline-end" className="pr-3">
                <kbd className="hidden rounded border bg-muted/60 px-1.5 py-0.5 font-sans text-[10px] font-medium text-muted-foreground sm:inline">/</kbd>
              </InputGroupAddon>
            )}
          </InputGroup>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={sort} onValueChange={(value) => onSortChange(value as MemberSort)}>
            <SelectTrigger className="h-11 w-44 gap-2 rounded-xl bg-card text-sm shadow-sm" aria-label="Sort members">
              <ActiveSortIcon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <SelectValue placeholder="Sort members" />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="relative flex rounded-xl border bg-muted/40 p-0.5" role="group" aria-label="Member display style">
            <span
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute left-0.5 top-0.5 h-9 w-9 rounded-lg bg-background shadow-sm ring-1 ring-border/60 transition-transform duration-200 ease-out motion-reduce:transition-none',
                compactView ? 'translate-x-9' : 'translate-x-0',
              )}
            />
            <button
              type="button"
              className={cn('relative z-10 flex h-9 w-9 items-center justify-center rounded-lg transition-colors', !compactView ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}
              aria-label="Card view"
              aria-pressed={!compactView}
              onClick={() => onViewChange(false)}
            >
              <Grid2X2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              className={cn('relative z-10 flex h-9 w-9 items-center justify-center rounded-lg transition-colors', compactView ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}
              aria-label="Compact list view"
              aria-pressed={compactView}
              onClick={() => onViewChange(true)}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex min-h-5 flex-wrap items-center gap-2 text-xs text-muted-foreground" aria-live="polite">
        <span className="tabular-nums">
          {hasFilters ? `${resultCount} of ${totalCount} members` : `${totalCount} ${totalCount === 1 ? 'member' : 'members'}`}
        </span>
        {sort !== 'custom' ? (
          <span className="rounded-full border bg-card px-2 py-0.5">Sorted: {activeSort.label}</span>
        ) : null}
        {hasFilters ? (
          <Button type="button" variant="ghost" size="sm" className="h-6 gap-1 px-2 text-xs" onClick={onClearFilters}>
            <X className="h-3 w-3" />Clear filters
          </Button>
        ) : null}
        {hasFilters && resultCount === 0 ? (
          <span className="w-full rounded-lg border border-dashed bg-muted/30 px-3 py-2 text-sm">
            No members match your search. Try a different name or clear the filters.
          </span>
        ) : null}
      </div>
    </div>
  );
}
