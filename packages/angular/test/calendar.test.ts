import { expect, test } from 'vitest';
import { addMonths, fromIso, fromParts, monthLength, parseTyped, RANGE, toIso, toParts, weekday, type RotorCalendar } from '../src/calendar.js';

const day = (iso: string) => fromIso(iso)!;
const typed = (text: string, order: 'dmy' | 'mdy' | 'ymd' = 'dmy', calendars: RotorCalendar[] = ['gregorian', 'hijri']) => {
  const found = parseTyped(text, order, calendars);
  return found && `${toIso(found.date)} ${found.calendar}`;
};

test('Hijri dates match the published Umm al-Qura calendar', () => {
  // First days of Ramadan 1445 to 1447, Shawwal 1446 and Muharram 1447.
  for (const [iso, year, month] of [['2024-03-11', 1445, 9], ['2025-03-01', 1446, 9], ['2026-02-18', 1447, 9], ['2025-03-30', 1446, 10], ['2025-06-26', 1447, 1]] as const) {
    expect(toParts(day(iso), 'hijri')).toEqual({ year, month, day: 1 });
    expect(toIso(fromParts({ year, month, day: 1 }, 'hijri')!)).toBe(iso);
  }
});

test('every supported Hijri month converts both ways and follows the one before', () => {
  let next = RANGE.hijri[0];
  for (let year = 1300; year <= 1600; year++) {
    for (let month = 1; month <= 12; month++) {
      const start = fromParts({ year, month, day: 1 }, 'hijri')!;
      expect(start).toBe(next);
      const length = monthLength(start, 'hijri');
      expect([29, 30]).toContain(length);
      expect(fromParts({ year, month, day: length + 1 }, 'hijri')).toBeNull();
      next += length;
    }
  }
  expect(next - 1).toBe(RANGE.hijri[1]);
});

test('months are added without running into the next one', () => {
  expect(toIso(addMonths(day('2027-01-31'), 1, 'gregorian'))).toBe('2027-02-28');
  expect(toIso(addMonths(day('2028-02-29'), 12, 'gregorian'))).toBe('2029-02-28');
  expect(toIso(addMonths(day('2027-01-15'), -1, 'gregorian'))).toBe('2026-12-15');
  expect(toParts(addMonths(day('2026-12-28'), 6, 'hijri'), 'hijri')).toEqual({ year: 1449, month: 1, day: 19 });
  expect(toParts(addMonths(day('2026-12-28'), -7, 'hijri'), 'hijri')).toEqual({ year: 1447, month: 12, day: 19 });
});

test('form values', () => {
  for (const bad of ['', null, undefined, '2026-02-30', '2026-13-01', '28/12/2026', '2026-12-28T10:00:00Z', new Date()]) expect(fromIso(bad)).toBeNull();
  expect(toIso(day('1969-12-31'))).toBe('1969-12-31');
  expect(weekday(day('2026-12-28'))).toBe(1);
  expect(weekday(day('1950-01-01'))).toBe(0);
});

test('typed dates', () => {
  for (const text of ['28/12/2026', '28-12-2026', '28.12.2026', ' 28 12 2026 ', '28122026', '2026-12-28', '2026/12/28']) expect(typed(text)).toBe('2026-12-28 gregorian');
  expect(typed('19/7/1448')).toBe('2026-12-28 hijri');
  expect(typed('19071448')).toBe('2026-12-28 hijri');
  expect(typed('3/7/2026')).toBe('2026-07-03 gregorian');
  expect(typed('3/7/2026', 'mdy')).toBe('2026-03-07 gregorian');
  expect(typed('20261228', 'ymd')).toBe('2026-12-28 gregorian');
  for (const text of ['', '28/12', '28/12/26', '31/02/2026', '30/13/2026', '0/1/2026', '30/02/1700', '31/7/1448', '1/1/1601', 'x', '28x12x2026', '028/1/2026']) expect(typed(text), text).toBeNull();
  // One calendar: a year from the other one is refused.
  expect(typed('19/7/1448', 'dmy', ['gregorian'])).toBeNull();
  expect(typed('28/12/2026', 'dmy', ['hijri'])).toBeNull();
});
