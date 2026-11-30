import { useCallback, useEffect, useRef, useState } from 'react';
import { addDays, format } from 'date-fns';

import { useMealActions, useMessSettings, type MealLog, type Member } from '@/lib/meal-context';
import { runMutation } from '@/lib/run-mutation';
import { normalizeBengaliDigits } from '@/lib/localized-number';
import { getDateInTimeZone } from '@/lib/date-utils';

type MealCountEditorOptions = {
  members: Pick<Member, 'id'>[];
  mealLogs: MealLog[];
  initialDate?: Date;
  cycleId?: string;
  onSave?: () => void;
};

const validMealCount = /^[0-9\u09E6-\u09EF]*\.?[0-9\u09E6-\u09EF]*$/;
const parseCount = (value: string) => {
  const parsed = Number.parseFloat(normalizeBengaliDigits(value || '0'));
  return Number.isFinite(parsed) ? parsed : 0;
};

export function useMealCountEditor({ members, mealLogs, initialDate, cycleId, onSave }: MealCountEditorOptions) {
  const { saveMealLogs } = useMealActions();
  const { timezone } = useMessSettings();
  const [date, setDate] = useState<Date>(initialDate ?? getDateInTimeZone(new Date(), timezone));
  const [mealCounts, setMealCounts] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const dirtyMembersRef = useRef(new Set<string>());
  const membersRef = useRef(members);
  const mealLogsRef = useRef(mealLogs);
  membersRef.current = members;
  mealLogsRef.current = mealLogs;

  useEffect(() => {
    setDate(initialDate ?? getDateInTimeZone(new Date(), timezone));
  }, [initialDate, timezone]);

  useEffect(() => {
    const dateKey = format(date, 'yyyy-MM-dd');
    dirtyMembersRef.current.clear();
    setMealCounts(Object.fromEntries(membersRef.current.map((member) => {
      const log = mealLogsRef.current.find((entry) => entry.memberId === member.id && entry.date === dateKey);
      return [member.id, log ? String(log.count) : '0'];
    })));
  }, [date]);

  useEffect(() => {
    const dateKey = format(date, 'yyyy-MM-dd');
    setMealCounts((previous) => {
      const next = { ...previous };
      for (const member of members) {
        if (dirtyMembersRef.current.has(member.id)) continue;
        const log = mealLogs.find((entry) => entry.memberId === member.id && entry.date === dateKey);
        next[member.id] = log ? String(log.count) : '0';
      }
      return next;
    });
  }, [date, mealLogs, members]);

  const updateCount = (memberId: string, delta: number) => {
    dirtyMembersRef.current.add(memberId);
    setMealCounts((previous) => {
      const current = parseCount(previous[memberId] || '0');
      return { ...previous, [memberId]: String(Math.max(0, current + delta)) };
    });
  };

  const setMealCount = (memberId: string, value: string) => {
    if (!validMealCount.test(value)) return;
    dirtyMembersRef.current.add(memberId);
    setMealCounts((previous) => ({ ...previous, [memberId]: value }));
  };

  const setAllCounts = useCallback((value: string) => {
    if (!validMealCount.test(value)) return;
    setMealCounts(() => {
      const next: Record<string, string> = {};
      for (const member of membersRef.current) {
        next[member.id] = value;
        dirtyMembersRef.current.add(member.id);
      }
      return next;
    });
  }, []);

  const countsForDate = useCallback((target: Date) => {
    const key = format(target, 'yyyy-MM-dd');
    return Object.fromEntries(membersRef.current.map((member) => {
      const log = mealLogsRef.current.find((entry) => entry.memberId === member.id && entry.date === key);
      return [member.id, log ? String(log.count) : '0'];
    }));
  }, []);

  const copyPreviousDay = useCallback(() => {
    setMealCounts(countsForDate(addDays(date, -1)));
    dirtyMembersRef.current = new Set(membersRef.current.map((member) => member.id));
  }, [countsForDate, date]);

  const resetCounts = useCallback(() => {
    setMealCounts(countsForDate(date));
    dirtyMembersRef.current.clear();
  }, [countsForDate, date]);

  const save = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await runMutation(async () => {
        await saveMealLogs(
          members.map((member) => ({ memberId: member.id, count: Math.max(0, parseCount(mealCounts[member.id] || '0')) })),
          format(date, 'yyyy-MM-dd'),
          cycleId,
        );
        onSave?.();
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    date, setDate, mealCounts, updateCount, setMealCount, isSubmitting, save,
    setAllCounts, copyPreviousDay, resetCounts, countsForDate,
  };
}
