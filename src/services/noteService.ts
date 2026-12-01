import type { Note, NoteFormValues, NoteLifecycleStatus } from '../types/note';
import { calculateDeadlineUrgency } from '../utils/statusUtils';
import { promisifyRequest, STORE_NAMES, withTransaction } from './database';

function normalizeDeadline(deadline: string | null | undefined): string | null {
  if (!deadline) return null;
  const trimmed = deadline.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function resolveStatusForOpenNote(
  deadline: string | null,
  referenceDate: Date = new Date(),
): Extract<NoteLifecycleStatus, 'active' | 'expired'> {
  if (!deadline) return 'active';
  return calculateDeadlineUrgency(deadline, referenceDate) === 'expired' ? 'expired' : 'active';
}

export async function getAllNotes(): Promise<Note[]> {
  return withTransaction(STORE_NAMES.NOTES, 'readonly', (tx) =>
    promisifyRequest<Note[]>(tx.objectStore(STORE_NAMES.NOTES).getAll()),
  );
}

export async function getNoteById(id: string): Promise<Note | undefined> {
  return withTransaction(STORE_NAMES.NOTES, 'readonly', (tx) =>
    promisifyRequest<Note | undefined>(tx.objectStore(STORE_NAMES.NOTES).get(id)),
  );
}

export async function createNote(
  input: NoteFormValues,
  now: Date = new Date(),
): Promise<Note> {
  const title = input.title.trim();
  if (!title) {
    throw new Error('Note title is required.');
  }

  const deadline = normalizeDeadline(input.deadline);
  const timestamp = now.getTime();
  const status = resolveStatusForOpenNote(deadline, now);

  const note: Note = {
    id: crypto.randomUUID(),
    title,
    description: input.description ?? '',
    createdAt: timestamp,
    updatedAt: timestamp,
    deadline,
    completedAt: null,
    status,
    archivedAt: null,
    restoredAt: null,
  };

  await withTransaction(STORE_NAMES.NOTES, 'readwrite', (tx) =>
    promisifyRequest(tx.objectStore(STORE_NAMES.NOTES).put(note)),
  );

  return note;
}

export async function updateNote(
  id: string,
  updates: NoteFormValues,
  now: Date = new Date(),
): Promise<Note> {
  const title = updates.title.trim();
  if (!title) {
    throw new Error('Note title is required.');
  }

  return withTransaction(STORE_NAMES.NOTES, 'readwrite', async (tx) => {
    const store = tx.objectStore(STORE_NAMES.NOTES);
    const existing = await promisifyRequest<Note | undefined>(store.get(id));
    if (!existing) {
      throw new Error(`Note "${id}" not found.`);
    }

    const deadline = normalizeDeadline(updates.deadline);
    const nextStatus: NoteLifecycleStatus =
      existing.status === 'completed' || existing.status === 'archived'
        ? existing.status
        : resolveStatusForOpenNote(deadline, now);

    const updated: Note = {
      ...existing,
      title,
      description: updates.description ?? '',
      deadline,
      updatedAt: now.getTime(),
      status: nextStatus,
      // If user moves an expired note's deadline to future, clear restoredAt
      restoredAt: nextStatus === 'active' ? null : existing.restoredAt ?? null,
    };

    await promisifyRequest(store.put(updated));
    return updated;
  });
}

export async function toggleNoteCompleted(
  id: string,
  completed: boolean,
  now: Date = new Date(),
): Promise<Note> {
  return withTransaction(STORE_NAMES.NOTES, 'readwrite', async (tx) => {
    const store = tx.objectStore(STORE_NAMES.NOTES);
    const existing = await promisifyRequest<Note | undefined>(store.get(id));
    if (!existing) {
      throw new Error(`Note "${id}" not found.`);
    }

    const timestamp = now.getTime();
    let updated: Note;

    if (completed) {
      updated = {
        ...existing,
        status: 'completed',
        completedAt: existing.completedAt ?? timestamp,
        archivedAt: null,
        updatedAt: timestamp,
      };
    } else {
      const nextStatus = resolveStatusForOpenNote(existing.deadline, now);
      updated = {
        ...existing,
        status: nextStatus,
        completedAt: null,
        archivedAt: null,
        updatedAt: timestamp,
        restoredAt: nextStatus === 'expired' ? timestamp : null,
      };
    }

    await promisifyRequest(store.put(updated));
    return updated;
  });
}

export async function deleteNoteWithAttachments(id: string): Promise<void> {
  await withTransaction(
    [STORE_NAMES.NOTES, STORE_NAMES.ATTACHMENTS],
    'readwrite',
    async (tx) => {
      const notesStore = tx.objectStore(STORE_NAMES.NOTES);
      const attachmentsStore = tx.objectStore(STORE_NAMES.ATTACHMENTS);
      const index = attachmentsStore.index('noteId');
      const attachmentKeys = await promisifyRequest<IDBValidKey[]>(index.getAllKeys(id));

      for (const key of attachmentKeys) {
        await promisifyRequest(attachmentsStore.delete(key));
      }

      await promisifyRequest(notesStore.delete(id));
    },
  );
}
