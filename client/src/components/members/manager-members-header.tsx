/**
 * Members hero header and split "Manage member" action group.
 */

import { Archive, ChevronDown, Clipboard, Plus, Send, Users } from 'lucide-react';

import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function MembersHeader({
  canManageMembers, archivedCount, onAdd, onInvite, onArchived, onManageInvites,
}: {
  canManageMembers: boolean;
  archivedCount: number;
  onAdd: () => void;
  onInvite: () => void;
  onArchived: () => void;
  onManageInvites: () => void;
}) {
  return (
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
  );
}
