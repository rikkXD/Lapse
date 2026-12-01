import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  closeDatabase,
  deleteDatabase,
  openDatabase,
  promisifyRequest,
  STORE_NAMES,
  withTransaction,
} from './database';

describe('database', () => {
  beforeEach(async () => {
    await deleteDatabase();
  });

  it('creates notes and attachments stores with expected indexes', async () => {
    const db = await openDatabase();

    expect(db.objectStoreNames.contains(STORE_NAMES.NOTES)).toBe(true);
    expect(db.objectStoreNames.contains(STORE_NAMES.ATTACHMENTS)).toBe(true);

    const tx = db.transaction([STORE_NAMES.NOTES, STORE_NAMES.ATTACHMENTS], 'readonly');
    const notesStore = tx.objectStore(STORE_NAMES.NOTES);
    const attachmentsStore = tx.objectStore(STORE_NAMES.ATTACHMENTS);

    expect(notesStore.indexNames.contains('status')).toBe(true);
    expect(notesStore.indexNames.contains('deadline')).toBe(true);
    expect(attachmentsStore.indexNames.contains('noteId')).toBe(true);
  });

  it('persists records across database reopen', async () => {
    const sample = {
      id: 'note-1',
      title: 'Renew passport',
      description: 'Bring forms',
      createdAt: 1000,
      updatedAt: 1000,
      deadline: '2026-12-15',
      completedAt: null,
      status: 'active',
      archivedAt: null,
    };

    await withTransaction(STORE_NAMES.NOTES, 'readwrite', async (tx) => {
      await promisifyRequest(tx.objectStore(STORE_NAMES.NOTES).put(sample));
    });

    await closeDatabase();

    const loaded = await withTransaction(STORE_NAMES.NOTES, 'readonly', (tx) =>
      promisifyRequest(tx.objectStore(STORE_NAMES.NOTES).get('note-1')),
    );

    expect(loaded).toEqual(sample);
  });
});
