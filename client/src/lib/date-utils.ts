import { format } from 'date-fns';

export function toDayKey(date: Date) {
  return format(date, 'yyyy-MM-dd');
}

export function getDefaultCycleName(dateValue: string | Date) {
  const date = dateValue instanceof Date ? dateValue : new Date(dateValue);
  const month = date.getMonth();
  const season = month >= 2 && month <= 4 ? 'Spring' : month >= 5 && month <= 7 ? 'Summer' : month >= 8 && month <= 10 ? 'Fall' : 'Winter';
  return `Meal ${season}-${String(date.getFullYear()).slice(-2)}`;
}

export type DayPeriod = 'beforeDawn' | 'morning' | 'afternoon' | 'evening' | 'night';

export function getDayPeriod(date = new Date()): DayPeriod {
  const hour = date.getHours();
  if (hour < 5) return 'beforeDawn';
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  if (hour < 21) return 'evening';
  return 'night';
}

export function getGreetingText(beforeDawnText = 'Good night') {
  const period = getDayPeriod();
  if (period === 'beforeDawn') return beforeDawnText;
  if (period === 'morning') return 'Good morning';
  if (period === 'afternoon') return 'Good afternoon';
  if (period === 'evening') return 'Good evening';
  return 'Good night';
}
