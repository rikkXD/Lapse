export const MS_PER_DAY = 24 * 60 * 60 * 1000;
export const ARCHIVE_GRACE_DAYS = 7;
export const ARCHIVE_GRACE_MS = ARCHIVE_GRACE_DAYS * MS_PER_DAY;

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface LocalDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

/**
 * Parses a YYYY-MM-DD calendar date string into numeric parts.
 * Returns null if invalid.
 */
export function parseLocalDateParts(dateStr: string | null | undefined): LocalDateParts | null {
  if (!dateStr) return null;
  const match = DATE_PATTERN.exec(dateStr.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const check = new Date(year, month - 1, day);
  if (
    check.getFullYear() !== year ||
    check.getMonth() !== month - 1 ||
    check.getDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

/**
 * Formats a Date into local YYYY-MM-DD.
 */
export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns the local start-of-day epoch timestamp (00:00:00.000 local time)
 * for a YYYY-MM-DD string, or null if invalid.
 */
export function getLocalStartOfDayTimestamp(dateStr: string | null | undefined): number | null {
  const parts = parseLocalDateParts(dateStr);
  if (!parts) return null;
  return new Date(parts.year, parts.month - 1, parts.day, 0, 0, 0, 0).getTime();
}

/**
 * Returns the integer local calendar day difference: (deadlineDate - referenceDate).
 * Positive = future days remaining, 0 = today, negative = days past.
 * Uses UTC midnight on local calendar parts to avoid DST 23h/25h off-by-one issues.
 */
export function getLocalDayDifference(
  deadlineStr: string,
  referenceDate: Date = new Date(),
): number | null {
  const target = parseLocalDateParts(deadlineStr);
  if (!target) return null;

  const targetUtc = Date.UTC(target.year, target.month - 1, target.day);
  const refUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );

  return Math.round((targetUtc - refUtc) / MS_PER_DAY);
}

/**
 * Formats a YYYY-MM-DD string for readable display in the user's locale.
 */
export function formatDeadlineDate(dateStr: string | null | undefined): string {
  const parts = parseLocalDateParts(dateStr);
  if (!parts) return 'No deadline';
  const localDate = new Date(parts.year, parts.month - 1, parts.day);
  return localDate.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Formats an epoch timestamp as a concise date + time string.
 */
export function formatTimestamp(timestamp: number | null | undefined): string {
  if (typeof timestamp !== 'number' || Number.isNaN(timestamp)) return '—';
  return new Date(timestamp).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Formats an epoch timestamp as a short calendar date.
 */
export function formatShortDate(timestamp: number | null | undefined): string {
  if (typeof timestamp !== 'number' || Number.isNaN(timestamp)) return '—';
  return new Date(timestamp).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Milliseconds until the next local midnight (plus a small buffer) for automatic date rollover checks.
 */
export function msUntilNextLocalMidnight(now: Date = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    1,
    0,
  );
  return Math.max(1000, nextMidnight.getTime() - now.getTime());
}
