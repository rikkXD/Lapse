import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  addAttachments,
  deleteAttachment,
  getAttachmentsByNoteId,
} from './attachmentService';
import { closeDatabase, deleteDatabase } from './database';
import { restoreArchivedNote, syncLifecycle } from './lifecycleService';
import {
  createNote,
  deleteNoteWithAttachments,
  getAllNotes,
  getNoteById,
  toggleNoteCompleted,
  updateNote,
} from './noteService';

describe('noteService, attachmentService, and lifecycleService', () => {
  beforeEach(async () => {
    await deleteDatabase();
  });

  it('performs full CRUD and attachment persistence across reopen', async () => {
    const now = new Date(2026, 11, 1, 10, 0, 0, 0);
    const created = await createNote(
      {
        title: 'Submit tax receipt',
        description: 'Upload PDF receipt before deadline',
        deadline: '2026-12-10',
      },
      now,
    );

    expect(created.status).toBe('active');
    expect(created.deadline).toBe('2026-12-10');

    const file = new File(['hello pdf content'], 'receipt.txt', { type: 'text/plain' });
    const attached = await addAttachments(created.id, [file]);
    expect(attached).toHaveLength(1);

    await closeDatabase();

    const loadedNote = await getNoteById(created.id);
    const loadedAttachments = await getAttachmentsByNoteId(created.id);
    expect(loadedNote?.title).toBe('Submit tax receipt');
    expect(loadedAttachments).toHaveLength(1);
    expect(loadedAttachments[0].fileName).toBe('receipt.txt');

    const updated = await updateNote(
      created.id,
      {
        title: 'Submit tax receipt (updated)',
        description: 'Updated description',
        deadline: null,
      },
      new Date(2026, 11, 2, 10, 0, 0, 0),
    );
    expect(updated.title).toBe('Submit tax receipt (updated)');
    expect(updated.deadline).toBeNull();

    await deleteAttachment(attached[0].id);
    expect(await getAttachmentsByNoteId(created.id)).toHaveLength(0);

    await addAttachments(created.id, [file]);
    await deleteNoteWithAttachments(created.id);
    expect(await getAllNotes()).toHaveLength(0);
    expect(await getAttachmentsByNoteId(created.id)).toHaveLength(0);
  });

  it('archives completed notes after 7 elapsed 24h periods and restores with attachments', async () => {
    const day0 = new Date(2026, 11, 1, 9, 0, 0, 0);
    const note = await createNote(
      { title: 'Finish report', description: '', deadline: '2026-12-20' },
      day0,
    );
    const file = new File(['report data'], 'report.txt', { type: 'text/plain' });
    await addAttachments(note.id, [file]);

    const completedAt = new Date(2026, 11, 2, 15, 0, 0, 0);
    await toggleNoteCompleted(note.id, true, completedAt);

    // 6 days 23 hours later -> still completed, not archived yet
    const before7Days = new Date(completedAt.getTime() + 7 * 24 * 60 * 60 * 1000 - 1000);
    const syncBefore = await syncLifecycle(before7Days);
    expect(syncBefore.archivedCount).toBe(0);
    expect((await getNoteById(note.id))?.status).toBe('completed');

    // Exactly 7 * 24h later -> archived
    const at7Days = new Date(completedAt.getTime() + 7 * 24 * 60 * 60 * 1000);
    const syncAt = await syncLifecycle(at7Days);
    expect(syncAt.archivedCount).toBe(1);
    expect((await getNoteById(note.id))?.status).toBe('archived');

    // Idempotent repeat sync
    const syncRepeat = await syncLifecycle(at7Days);
    expect(syncRepeat.archivedCount).toBe(0);

    // Restore preserves attachments and clears completed/archived timestamps
    const restored = await restoreArchivedNote(note.id, new Date(2026, 11, 10, 12, 0, 0, 0));
    expect(restored.status).toBe('active');
    expect(restored.completedAt).toBeNull();
    expect(restored.archivedAt).toBeNull();
    expect(await getAttachmentsByNoteId(note.id)).toHaveLength(1);
  });

  it('expires at local start-of-day, archives 7 days later, and never expires no-deadline notes', async () => {
    const createdAt = new Date(2026, 11, 1, 10, 0, 0, 0);
    const dated = await createNote(
      { title: 'Renew license', description: '', deadline: '2026-12-03' },
      createdAt,
    );
    const undated = await createNote(
      { title: 'Evergreen ideas', description: '', deadline: null },
      createdAt,
    );

    // On Dec 3 at 00:00:00 local -> dated expires
    const dec3Start = new Date(2026, 11, 3, 0, 0, 0, 0);
    const syncExpire = await syncLifecycle(dec3Start);
    expect(syncExpire.expiredCount).toBe(1);
    expect((await getNoteById(dated.id))?.status).toBe('expired');
    expect((await getNoteById(undated.id))?.status).toBe('active');

    // Just before Dec 10 00:00 -> still expired
    const dec9Late = new Date(2026, 11, 9, 23, 59, 59, 0);
    await syncLifecycle(dec9Late);
    expect((await getNoteById(dated.id))?.status).toBe('expired');

    // At Dec 10 00:00 (7 * 24h after Dec 3 00:00) -> archived
    const dec10Start = new Date(2026, 11, 10, 0, 0, 0, 0);
    const syncArchive = await syncLifecycle(dec10Start);
    expect(syncArchive.archivedCount).toBe(1);
    expect((await getNoteById(dated.id))?.status).toBe('archived');
    expect((await getNoteById(undated.id))?.status).toBe('active');

    // Restoring an expired archived note gives a fresh 7-day grace window
    const restoreTime = new Date(2026, 11, 12, 14, 0, 0, 0);
    const restored = await restoreArchivedNote(dated.id, restoreTime);
    expect(restored.status).toBe('expired');
    expect(restored.archivedAt).toBeNull();

    // Immediately running syncLifecycle does NOT re-archive it
    const immediateSync = await syncLifecycle(new Date(restoreTime.getTime() + 60_000));
    expect(immediateSync.archivedCount).toBe(0);
    expect((await getNoteById(dated.id))?.status).toBe('expired');
  });
});
