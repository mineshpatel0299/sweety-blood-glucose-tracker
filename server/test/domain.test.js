import { describe, it, expect } from 'vitest';
import {
  validateReading,
  reportRanges,
  summarize,
  todayInTimezone,
  isValidDate,
} from '../../shared/domain.js';
const valid = { date: '2026-10-15', slot: 'fasting', value: 100 };
describe('reading validation', () => {
  it.each(['', null, undefined])('requires a value (%s)', (value) =>
    expect(validateReading({ ...valid, value }, '2026-10-15').value).toBe(
      'Please enter a glucose value.',
    ),
  );
  it.each([39, 601, 80.5, '1e2', true, {}, ' ', -100])('rejects invalid values (%s)', (value) =>
    expect(validateReading({ ...valid, value }, '2026-10-15').value).toBeTruthy(),
  );
  it.each([40, 600, '125'])('accepts valid boundary and form values (%s)', (value) =>
    expect(validateReading({ ...valid, value }, '2026-10-15')).toEqual({}),
  );
  it('rejects future dates and impossible dates', () => {
    expect(validateReading({ ...valid, date: '2026-10-16' }, '2026-10-15').date).toBe(
      'Date cannot be in the future.',
    );
    expect(isValidDate('2026-02-30')).toBe(false);
    expect(isValidDate('2024-02-29')).toBe(true);
    expect(isValidDate('2026-2-1')).toBe(false);
  });
  it('rejects invented slots', () =>
    expect(validateReading({ ...valid, slot: 'snack' }, '2026-10-15').slot).toBeTruthy());
  it('calculates today in the configured timezone', () =>
    expect(todayInTimezone('Asia/Kolkata', new Date('2026-10-14T20:00:00Z'))).toBe('2026-10-15'));
});
describe('reports', () => {
  it('uses an inclusive selected date and previous calendar month', () =>
    expect(reportRanges('2026-10-15')).toEqual({
      daily: { from: '2026-10-15', to: '2026-10-15' },
      mtd: { from: '2026-10-01', to: '2026-10-15' },
      monthly: { from: '2026-09-01', to: '2026-09-30' },
    }));
  it('handles January rollover', () =>
    expect(reportRanges('2026-01-15').monthly).toEqual({ from: '2025-12-01', to: '2025-12-31' }));
  it('handles leap years', () => expect(reportRanges('2024-03-15').monthly.to).toBe('2024-02-29'));
  it('returns an explicit empty summary', () =>
    expect(summarize([])).toEqual({ highest: null, lowest: null, average: null, count: 0 }));
  it('rounds averages to one decimal', () =>
    expect(summarize([100, 120, 131].map((value) => ({ value })))).toEqual({
      highest: 131,
      lowest: 100,
      average: 117,
      count: 3,
    }));
  it('keeps a fractional average', () =>
    expect(summarize([100, 101, 101].map((value) => ({ value }))).average).toBe(100.7));
});
