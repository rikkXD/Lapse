import type { Note } from '../types/note';
import { ARCHIVE_GRACE_MS, getLocalStartOfDayTimestamp } from '../utils/dateUtils';
import { calculateDeadlineUrgency } from '../utils/statusUtils';
import { promisifyRequest, STORE_NAMES, withTransaction } from './database';

export interface LifecycleSyncResult {
  notes: Note[];
  expiredCount: number;
  archivedCount: number;
}

/**
 * Computes the next lifecycle state for a single note at `now`,
 * returning a new Note object if a transition occurred, or null if unchanged.
 */
export function evaluateNoteLifecycle(note: Note, now: Date = new Date()): Note | null {
  const nowMs = now.getTime();

  if (note.status === 'archived') {
    return null;
  }

  if (note.status === 'completed') {
    const completedAnchor = note.completedAt ?? note.updatedAt;
    if (nowMs >= completedAnchor + ARCHIVE_GRACE_MS) {
      return {
        ...note,
        status: 'archived',
        archivedAt: note.archivedAt ?? nowMs,
      };
    }
    return null;
  }

  // Active or already expired notes without a deadline never expire or auto-archive.
  if (!note.deadline) {
    if (note.status === 'expired') {
      return {
        ...note,
        status: 'active',
      };
    }
    return null;
  }

  const expirationTs = getLocalStartOfDayTimestamp(note.deadline);
  if (expirationTs === null) {
    return null;
  }

  const isExpiredByDate = nowMs >= expirationTs;
  if (!isExpiredByDate) {
    // If deadline is in the future (e.g., clock/timezone shift), ensure status is active.
    if (note.status === 'expired') {
      return {
        ...note,
        status: 'active',
      };
    }
    return null;
  }

  // Deadline is reached or passed. Check if 7 elapsed 24h periods have passed.
  const graceAnchor = Math.max(expirationTs, note.restoredAt ?? 0);
  if (nowMs >= graceAnchor + ARCHIVE_GRACE_MS) {
    return {
      ...note,
      status: 'archived',
      archivedAt: note.archivedAt ?? nowMs,
    };
  }

  if (note.status !== 'expired') {
    return {
      ...note,
      status: 'expired',
    };
  }

  return null;
}

/**
 * Idempotently evaluates all notes and persists any lifecycle transitions (active -> expired,
 * completed/expired -> archived after 7 days) inside one IndexedDB transaction.
 */
export async function syncLifecycle(now: Date = new Date()): Promise<LifecycleSyncResult> {
  return withTransaction(STORE_NAMES.NOTES, 'readwrite', async (tx) => {
    const store = tx.objectStore(STORE_NAMES.NOTES);
    const allNotes = await promisifyRequest<Note[]>(store.getAll());

    let expiredCount = 0;
    let archivedCount = 0;
    const resultNotes: Note[] = [];

    for (const note of allNotes) {
      const updated = evaluateNoteLifecycle(note, now);
      if (updated) {
        await promisifyRequest(store.put(updated));
        resultNotes.push(updated);

        if (updated.status === 'expired' && note.status !== 'expired') {
          expiredCount += 1;
        } else if (updated.status === 'archived' && note.status !== 'archived') {
          archivedCount += 1;
        }
      } else {
        resultNotes.push(note);
      }
    }

    return {
      notes: resultNotes,
      expiredCount,
      archivedCount,
    };
  });
}

/**
 * Restores an archived note back to the active workspace while preserving its attachments.
 */
export async function restoreArchivedNote(
  noteId: string,
  now: Date = new Date(),
): Promise<Note> {
  return withTransaction(STORE_NAMES.NOTES, 'readwrite', async (tx) => {
    const store = tx.objectStore(STORE_NAMES.NOTES);
    const existing = await promisifyRequest<Note | undefined>(store.get(noteId));
    if (!existing) {
      throw new Error(`Note "${noteId}" not found.`);
    }

    const nowMs = now.getTime();
    const isStillPastDue =
      existing.deadline !== null &&
      calculateDeadlineUrgency(existing.deadline, now) === 'expired';

    const restored: Note = {
      ...existing,
      status: isStillPastDue ? 'expired' : 'active',
      completedAt: null,
      archivedAt: null,
      updatedAt: nowMs,
      restoredAt: isStillPastDue ? nowMs : null,
    };

    await promisifyRequest(store.put(restored));
    return restored;
  });
}
