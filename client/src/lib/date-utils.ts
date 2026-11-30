import { format } from 'date-fns';

export function toDayKey(date: Date) {
  return format(date, 'yyyy-MM-dd');
}

export const DEFAULT_MESS_TIMEZONE = 'Asia/Dhaka';

export function getDateInTimeZone(date: Date = new Date(), timeZone = DEFAULT_MESS_TIMEZONE) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(date);
    const values = new Map(parts.map((part) => [part.type, Number(part.value)]));
    return new Date(
      values.get('year') ?? date.getFullYear(),
      (values.get('month') ?? date.getMonth() + 1) - 1,
      values.get('day') ?? date.getDate(),
      values.get('hour') ?? date.getHours(),
      values.get('minute') ?? date.getMinutes(),
      values.get('second') ?? date.getSeconds(),
    );
  } catch {
    return date;
  }
}

export function getDateKeyInTimeZone(date: Date = new Date(), timeZone = DEFAULT_MESS_TIMEZONE) {
  return format(getDateInTimeZone(date, timeZone), 'yyyy-MM-dd');
}

export function getStartOfDayUtcInTimeZone(date: Date, timeZone = DEFAULT_MESS_TIMEZONE) {
  const target = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  let timestamp = target;
  try {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone,
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
      }).formatToParts(new Date(timestamp));
      const values = new Map(parts.map((part) => [part.type, Number(part.value)]));
      const represented = Date.UTC(
        values.get('year') ?? date.getFullYear(),
        (values.get('month') ?? date.getMonth() + 1) - 1,
        values.get('day') ?? date.getDate(),
        values.get('hour') ?? 0,
        values.get('minute') ?? 0,
        values.get('second') ?? 0,
      );
      const difference = target - represented;
      timestamp += difference;
      if (difference === 0) break;
    }
    return new Date(timestamp);
  } catch {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }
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

export function getGreetingText(beforeDawnText = 'Good night', date = new Date()) {
  const period = getDayPeriod(date);
  if (period === 'beforeDawn') return beforeDawnText;
  if (period === 'morning') return 'Good morning';
  if (period === 'afternoon') return 'Good afternoon';
  if (period === 'evening') return 'Good evening';
  return 'Good night';
}
