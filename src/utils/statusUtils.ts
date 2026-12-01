import type { DeadlineUrgency, Note } from '../types/note';
import { getLocalDayDifference } from './dateUtils';

export interface UrgencyDisplayMeta {
  label: string;
  badgeClassName: string;
  dotClassName: string;
}

export const URGENCY_META: Record<DeadlineUrgency, UrgencyDisplayMeta> = {
  safe: {
    label: 'Safe',
    badgeClassName: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClassName: 'bg-emerald-500',
  },
  approaching: {
    label: 'Approaching',
    badgeClassName: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClassName: 'bg-amber-500',
  },
  urgent: {
    label: 'Urgent',
    badgeClassName: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClassName: 'bg-rose-500',
  },
  expired: {
    label: 'Expired',
    badgeClassName: 'bg-slate-800 text-slate-100 border-slate-700',
    dotClassName: 'bg-slate-900',
  },
  'no-deadline': {
    label: 'No Deadline',
    badgeClassName: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClassName: 'bg-slate-400',
  },
  completed: {
    label: 'Completed',
    badgeClassName: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClassName: 'bg-slate-500',
  },
  archived: {
    label: 'Archived',
    badgeClassName: 'bg-slate-100 text-slate-500 border-slate-200',
    dotClassName: 'bg-slate-400',
  },
};

/**
 * Calculates deadline urgency from a deadline string and reference date.
 * - 7+ days: Safe (Green)
 * - 3-6 days: Approaching (Yellow)
 * - 1-2 days: Urgent (Red)
 * - 0 or negative (deadline reached or passed): Expired (Dark)
 * - null / invalid: No Deadline (Neutral)
 */
export function calculateDeadlineUrgency(
  deadline: string | null,
  referenceDate: Date = new Date(),
): Exclude<DeadlineUrgency, 'completed' | 'archived'> {
  if (!deadline) {
    return 'no-deadline';
  }

  const diffDays = getLocalDayDifference(deadline, referenceDate);
  if (diffDays === null) {
    return 'no-deadline';
  }

  if (diffDays <= 0) {
    return 'expired';
  }
  if (diffDays <= 2) {
    return 'urgent';
  }
  if (diffDays <= 6) {
    return 'approaching';
  }
  return 'safe';
}

/**
 * Computes the effective display status for a note, preserving lifecycle precedence:
 * archived > completed > dynamic deadline urgency.
 */
export function getNoteDisplayStatus(
  note: Pick<Note, 'status' | 'deadline'>,
  referenceDate: Date = new Date(),
): DeadlineUrgency {
  if (note.status === 'archived') {
    return 'archived';
  }
  if (note.status === 'completed') {
    return 'completed';
  }
  return calculateDeadlineUrgency(note.deadline, referenceDate);
}

/**
 * Returns a human-readable relative countdown label for a deadline.
 */
export function getDeadlineCountdownText(
  note: Pick<Note, 'status' | 'deadline'>,
  referenceDate: Date = new Date(),
): string {
  if (note.status === 'completed') {
    return 'Completed';
  }
  if (note.status === 'archived') {
    return 'Archived';
  }
  if (!note.deadline) {
    return 'No deadline';
  }

  const diffDays = getLocalDayDifference(note.deadline, referenceDate);
  if (diffDays === null) {
    return 'No deadline';
  }
  if (diffDays === 0) {
    return 'Due today (Expired)';
  }
  if (diffDays < 0) {
    const overdue = Math.abs(diffDays);
    return overdue === 1 ? 'Expired 1 day ago' : `Expired ${overdue} days ago`;
  }
  if (diffDays === 1) {
    return '1 day left';
  }
  return `${diffDays} days left`;
}

/**
 * Indicates whether a note should receive visual dimming (completed or expired).
 */
export function isNoteDimmed(
  note: Pick<Note, 'status' | 'deadline'>,
  referenceDate: Date = new Date(),
): boolean {
  if (note.status === 'completed' || note.status === 'expired') {
    return true;
  }
  if (note.status === 'active' && note.deadline) {
    return calculateDeadlineUrgency(note.deadline, referenceDate) === 'expired';
  }
  return false;
}
