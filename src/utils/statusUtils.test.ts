import { describe, expect, it } from 'vitest';
import {
  ARCHIVE_GRACE_MS,
  getLocalDayDifference,
  getLocalStartOfDayTimestamp,
  toLocalDateString,
} from './dateUtils';
import {
  calculateDeadlineUrgency,
  getDeadlineCountdownText,
  getNoteDisplayStatus,
  isNoteDimmed,
} from './statusUtils';

describe('dateUtils & statusUtils', () => {
  const reference = new Date(2026, 11, 1, 14, 30, 0, 0); // Dec 1, 2026 14:30 local

  it('computes exact local calendar day differences', () => {
    expect(toLocalDateString(reference)).toBe('2026-12-01');
    expect(getLocalDayDifference('2026-12-01', reference)).toBe(0);
    expect(getLocalDayDifference('2026-12-02', reference)).toBe(1);
    expect(getLocalDayDifference('2026-12-08', reference)).toBe(7);
    expect(getLocalDayDifference('2026-11-30', reference)).toBe(-1);
  });

  it('computes local start-of-day timestamp accurately', () => {
    const startTs = getLocalStartOfDayTimestamp('2026-12-01');
    expect(startTs).toBe(new Date(2026, 11, 1, 0, 0, 0, 0).getTime());
    expect(ARCHIVE_GRACE_MS).toBe(7 * 24 * 60 * 60 * 1000);
  });

  it('classifies all deadline urgency thresholds correctly', () => {
    expect(calculateDeadlineUrgency(null, reference)).toBe('no-deadline');
    expect(calculateDeadlineUrgency('2026-11-29', reference)).toBe('expired');
    expect(calculateDeadlineUrgency('2026-12-01', reference)).toBe('expired'); // Today is expired
    expect(calculateDeadlineUrgency('2026-12-02', reference)).toBe('urgent'); // 1 day
    expect(calculateDeadlineUrgency('2026-12-03', reference)).toBe('urgent'); // 2 days
    expect(calculateDeadlineUrgency('2026-12-04', reference)).toBe('approaching'); // 3 days
    expect(calculateDeadlineUrgency('2026-12-07', reference)).toBe('approaching'); // 6 days
    expect(calculateDeadlineUrgency('2026-12-08', reference)).toBe('safe'); // 7 days
    expect(calculateDeadlineUrgency('2026-12-20', reference)).toBe('safe'); // >7 days
  });

  it('preserves lifecycle status precedence over deadline urgency', () => {
    expect(
      getNoteDisplayStatus({ status: 'completed', deadline: '2026-12-02' }, reference),
    ).toBe('completed');
    expect(
      getNoteDisplayStatus({ status: 'archived', deadline: '2026-12-01' }, reference),
    ).toBe('archived');
    expect(
      getNoteDisplayStatus({ status: 'active', deadline: '2026-12-02' }, reference),
    ).toBe('urgent');
  });

  it('identifies dimmed notes and formats countdown text', () => {
    expect(isNoteDimmed({ status: 'completed', deadline: null }, reference)).toBe(true);
    expect(isNoteDimmed({ status: 'expired', deadline: '2026-12-01' }, reference)).toBe(true);
    expect(isNoteDimmed({ status: 'active', deadline: '2026-12-01' }, reference)).toBe(true);
    expect(isNoteDimmed({ status: 'active', deadline: '2026-12-02' }, reference)).toBe(false);
    expect(isNoteDimmed({ status: 'active', deadline: null }, reference)).toBe(false);

    expect(
      getDeadlineCountdownText({ status: 'active', deadline: '2026-12-01' }, reference),
    ).toBe('Due today (Expired)');
    expect(
      getDeadlineCountdownText({ status: 'active', deadline: '2026-12-02' }, reference),
    ).toBe('1 day left');
    expect(
      getDeadlineCountdownText({ status: 'active', deadline: '2026-12-05' }, reference),
    ).toBe('4 days left');
  });
});
