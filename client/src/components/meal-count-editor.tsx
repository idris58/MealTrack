import { useMemo, useState } from 'react';
import { CalendarDays, Check, ClipboardCopy, Copy, Minus, Plus, RotateCcw, Search, Users } from 'lucide-react';
import { format } from 'date-fns';

import { useMealCountEditor } from '@/hooks/use-meal-count-editor';
import { parseLocalizedDecimal } from '@/lib/localized-number';
import type { MealLog, Member } from '@/lib/meal-context';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { displayMealCount, mealHeatClass } from '@/components/meals/meal-types';

type MealCountEditorProps = {
  members: Member[];
  mealLogs: MealLog[];
  initialDate?: Date;
  cycleId?: string;
  onClose: () => void;
  submitLabel?: string;
  className?: string;
};

export function MealCountEditor({
  members, mealLogs, initialDate, cycleId, onClose, submitLabel = 'Save Daily Log', className,
}: MealCountEditorProps) {
  const editor = useMealCountEditor({ members, mealLogs, initialDate, cycleId, onSave: onClose });
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const dateKey = format(editor.date, 'yyyy-MM-dd');
  const yesterdayKey = format(new Date(editor.date.getFullYear(), editor.date.getMonth(), editor.date.getDate() - 1), 'yyyy-MM-dd');

  const loggedIds = useMemo(() => new Set(
    mealLogs.filter((log) => log.date === dateKey).map((log) => log.memberId),
  ), [dateKey, mealLogs]);
  const yesterdayIds = useMemo(() => new Set(
    mealLogs.filter((log) => log.date === yesterdayKey).map((log) => log.memberId),
  ), [yesterdayKey, mealLogs]);

  const visibleMembers = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return term ? members.filter((member) => member.name.toLocaleLowerCase().includes(term)) : members;
  }, [members, search]);

  const hasYesterday = yesterdayIds.size > 0;

  const copyYesterday = () => {
    editor.copyPreviousDay();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <TooltipProvider>
    <form onSubmit={(event) => { event.preventDefault(); void editor.save(); }} className={cn('space-y-4 pt-1', className)}>
      {/* Date */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Date</label>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="h-10 w-full justify-start gap-2 text-left text-sm font-normal">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              {format(editor.date, 'PPP')}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[18rem] rounded-xl border bg-card p-0 shadow-2xl" align="center">
            <Calendar mode="single" selected={editor.date} onSelect={(date) => date && editor.setDate(date)} initialFocus className="p-3" />
          </PopoverContent>
        </Popover>
      </div>

      {/* Bulk actions */}
      <div className="rounded-xl border bg-muted/25 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant="outline" className="h-8 gap-1.5" onClick={() => editor.setAllCounts('2')}>
            <Users className="h-3.5 w-3.5" />Everyone = 2
          </Button>
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={hasYesterday ? undefined : 0}>
                <Button type="button" size="sm" variant="outline" className="h-8 gap-1.5" disabled={!hasYesterday} onClick={copyYesterday}>
                  {copied ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy yesterday'}
                </Button>
              </span>
            </TooltipTrigger>
            {!hasYesterday ? <TooltipContent>No meal logs were saved for yesterday.</TooltipContent> : null}
          </Tooltip>
          <Button type="button" size="sm" variant="ghost" className="h-8 gap-1.5 ml-auto" onClick={editor.resetCounts}>
            <RotateCcw className="h-3.5 w-3.5" />Reset
          </Button>
        </div>
      </div>

      {/* Member search */}
      <InputGroup className="h-10 rounded-xl bg-card">
        <InputGroupAddon><Search className="h-4 w-4" /></InputGroupAddon>
        <InputGroupInput
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search members…"
          aria-label="Search members in editor"
        />
      </InputGroup>

      {/* Member rows */}
      <div className="max-h-[38vh] space-y-2 overflow-y-auto pr-1">
        {visibleMembers.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No members match “{search}”.</p>
        ) : visibleMembers.map((member) => {
          const raw = editor.mealCounts[member.id] ?? '0';
          const value = parseLocalizedDecimal(raw) || 0;
          return (
            <div key={member.id} className="flex items-center justify-between gap-3 rounded-xl border bg-card px-3 py-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar className="h-8 w-8 shrink-0 text-xs">
                  <AvatarFallback>{member.avatar || member.name.slice(0, 1).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{member.name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {loggedIds.has(member.id)
                      ? 'Already logged · editing'
                      : yesterdayIds.has(member.id)
                        ? <span className="inline-flex items-center gap-1"><Copy className="h-2.5 w-2.5" />Logged yesterday</span>
                        : 'No log yet'}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  aria-label={`Decrease ${member.name} by half`}
                  onClick={() => editor.updateCount(member.id, -0.5)}
                >
                  <Minus className="h-3.5 w-3.5" />
                </Button>
                <div className="flex flex-col items-center gap-0.5">
                  <Input
                    className="h-8 w-16 px-1 text-center font-heading text-sm font-semibold tabular-nums"
                    inputMode="decimal"
                    aria-label={`Meals for ${member.name}`}
                    value={raw}
                    onChange={(event) => editor.setMealCount(member.id, event.target.value)}
                  />
                  {value > 0 ? (
                    <span className={cn('rounded px-1.5 text-[10px] font-semibold tabular-nums', mealHeatClass(value))}>
                      {displayMealCount(value)}
                    </span>
                  ) : null}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  aria-label={`Increase ${member.name} by half`}
                  onClick={() => editor.updateCount(member.id, 0.5)}
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <Button type="submit" variant="success" className="h-10 w-full font-semibold" disabled={editor.isSubmitting}>
        {editor.isSubmitting ? 'Saving…' : submitLabel}
      </Button>
    </form>
    </TooltipProvider>
  );
}
