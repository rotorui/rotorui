// Dates here are whole days since 1 January 1970, so time zones cannot move them.

export type RotorCalendar = 'gregorian' | 'hijri';

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export type DateOrder = 'dmy' | 'mdy' | 'ymd';

const DAY = 86_400_000;
const FIRST_HIJRI_YEAR = 1300;
const LAST_HIJRI_YEAR = 1600;

/** The days each calendar supports. Umm al-Qura is only defined for 1300 to 1600 AH. */
export const RANGE: Record<RotorCalendar, readonly [first: number, last: number]> = {
  // From 1700, so that a Hijri year typed by mistake is refused.
  gregorian: [Date.UTC(1700, 0, 1) / DAY, Date.UTC(9999, 11, 31) / DAY],
  hijri: [Date.UTC(1882, 10, 12) / DAY, Date.UTC(2174, 10, 25) / DAY],
};

let hijriFormat: Intl.DateTimeFormat | undefined;

export function toParts(date: number, calendar: RotorCalendar): DateParts {
  if (calendar === 'gregorian') {
    const utc = new Date(date * DAY);
    return { year: utc.getUTCFullYear(), month: utc.getUTCMonth() + 1, day: utc.getUTCDate() };
  }
  hijriFormat ??= new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
  const parts: DateParts = { year: 0, month: 0, day: 0 };
  for (const { type, value } of hijriFormat.formatToParts(date * DAY)) {
    if (type === 'year' || type === 'month' || type === 'day') parts[type] = parseInt(value, 10);
  }
  return parts;
}

export const monthStart = (date: number, calendar: RotorCalendar): number => date - toParts(date, calendar).day + 1;

export function monthLength(date: number, calendar: RotorCalendar): number {
  const start = monthStart(date, calendar);
  // Months have 28 to 31 days, so 32 days after the first is always in the next one.
  return monthStart(start + 32, calendar) - start;
}

function firstOfMonth(year: number, month: number, calendar: RotorCalendar): number {
  if (calendar === 'gregorian') return Date.UTC(year, month - 1, 1) / DAY;
  // Lands in the middle of the month or of one next to it.
  let date = RANGE.hijri[0] + Math.round((year - FIRST_HIJRI_YEAR) * 354.367 + (month - 1) * 29.53) + 14;
  for (;;) {
    const at = toParts(date, calendar);
    const months = (year - at.year) * 12 + month - at.month;
    if (!months) return date - at.day + 1;
    date += Math.round(months * 29.53);
  }
}

/** The day for a date in a calendar, or `null` if there is no such date. */
export function fromParts({ year, month, day }: DateParts, calendar: RotorCalendar): number | null {
  if (month < 1 || month > 12 || day < 1) return null;
  if (calendar === 'hijri' && (year < FIRST_HIJRI_YEAR || year > LAST_HIJRI_YEAR)) return null;
  if (calendar === 'gregorian' && (year < 1700 || year > 9999)) return null;
  const start = firstOfMonth(year, month, calendar);
  return day > monthLength(start, calendar) ? null : start + day - 1;
}

/** Moves by whole months. The 31st becomes the last day of a shorter month. */
export function addMonths(date: number, months: number, calendar: RotorCalendar): number {
  const { year, month, day } = toParts(date, calendar);
  const count = year * 12 + month - 1 + months;
  const start = firstOfMonth(Math.floor(count / 12), (count % 12) + 1, calendar);
  return start + Math.min(day, monthLength(start, calendar)) - 1;
}

export const toIso = (date: number): string => new Date(date * DAY).toISOString().slice(0, 10);

export function fromIso(text: unknown): number | null {
  if (typeof text !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(text)) return null;
  const date = Date.parse(text) / DAY;
  // Some browsers read 2026-02-31 as 3 March.
  return Number.isInteger(date) && toIso(date) === text ? date : null;
}

export function today(): number {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY;
}

/** Saturday is 6 and Sunday is 0. */
export const weekday = (date: number): number => (((date + 4) % 7) + 7) % 7;

/**
 * Reads a typed date that has been converted to 0-9 digits. With two calendars, the year decides
 * which one was meant.
 */
export function parseTyped(text: string, order: DateOrder, calendars: readonly RotorCalendar[]): { date: number; calendar: RotorCalendar } | null {
  const joined = order === 'ymd' ? /^(\d{4})(\d\d)(\d\d)$/ : /^(\d\d)(\d\d)(\d{4})$/;
  const found = text.trim().match(joined) ?? text.trim().match(/^(\d{1,4})[\s./\\،,-]+(\d{1,2})[\s./\\،,-]+(\d{1,4})$/);
  if (!found) return null;
  const [a, b, c] = [found[1]!, found[2]!, found[3]!];
  let parts: DateParts;
  if (a.length === 4 && c.length < 3) parts = { year: +a, month: +b, day: +c };
  else if (c.length === 4 && a.length < 3) parts = order === 'mdy' ? { year: +c, month: +a, day: +b } : { year: +c, month: +b, day: +a };
  else return null;
  const isHijriYear = parts.year >= FIRST_HIJRI_YEAR && parts.year <= LAST_HIJRI_YEAR;
  const calendar = calendars.length > 1 ? (isHijriYear ? 'hijri' : 'gregorian') : calendars[0]!;
  const date = fromParts(parts, calendar);
  return date === null ? null : { date, calendar };
}
