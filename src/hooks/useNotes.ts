import { useCallback, useEffect, useState } from 'react';
import {
  addAttachments,
  deleteAttachment,
  getAllAttachments,
} from '../services/attachmentService';
import { restoreArchivedNote, syncLifecycle } from '../services/lifecycleService';
import {
  createNote,
  deleteNoteWithAttachments,
  toggleNoteCompleted,
  updateNote,
} from '../services/noteService';
import type { Attachment, Note, NoteFormValues } from '../types/note';

export type AttachmentsByNoteId = Record<string, Attachment[]>;

function groupAttachmentsByNote(attachments: Attachment[]): AttachmentsByNoteId {
  const grouped: AttachmentsByNoteId = {};
  for (const attachment of attachments) {
    if (!grouped[attachment.noteId]) {
      grouped[attachment.noteId] = [];
    }
    grouped[attachment.noteId].push(attachment);
  }
  for (const key of Object.keys(grouped)) {
    grouped[key].sort((a, b) => a.uploadedAt - b.uploadedAt);
  }
  return grouped;
}

export function useNotes(now: Date) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [attachmentsByNoteId, setAttachmentsByNoteId] = useState<AttachmentsByNoteId>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWorkspace = useCallback(async (referenceDate: Date) => {
    try {
      const [lifecycleResult, allAttachments] = await Promise.all([
        syncLifecycle(referenceDate),
        getAllAttachments(),
      ]);
      setNotes(lifecycleResult.notes);
      setAttachmentsByNoteId(groupAttachmentsByNote(allAttachments));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notes from local storage.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([syncLifecycle(now), getAllAttachments()])
      .then(([lifecycleResult, allAttachments]) => {
        if (cancelled) return;
        setNotes(lifecycleResult.notes);
        setAttachmentsByNoteId(groupAttachmentsByNote(allAttachments));
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load notes from local storage.');
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [now]);

  const createNoteWithAttachments = useCallback(
    async (values: NoteFormValues, files: File[]) => {
      const created = await createNote(values, new Date());
      if (files.length > 0) {
        await addAttachments(created.id, files);
      }
      await loadWorkspace(new Date());
      return created;
    },
    [loadWorkspace],
  );

  const updateNoteWithAttachments = useCallback(
    async (
      noteId: string,
      values: NoteFormValues,
      filesToAdd: File[],
      attachmentIdsToDelete: string[],
    ) => {
      const updated = await updateNote(noteId, values, new Date());
      for (const attId of attachmentIdsToDelete) {
        await deleteAttachment(attId);
      }
      if (filesToAdd.length > 0) {
        await addAttachments(noteId, filesToAdd);
      }
      await loadWorkspace(new Date());
      return updated;
    },
    [loadWorkspace],
  );

  const toggleCompleted = useCallback(
    async (noteId: string, completed: boolean) => {
      const updated = await toggleNoteCompleted(noteId, completed, new Date());
      await loadWorkspace(new Date());
      return updated;
    },
    [loadWorkspace],
  );

  const restoreNote = useCallback(
    async (noteId: string) => {
      const restored = await restoreArchivedNote(noteId, new Date());
      await loadWorkspace(new Date());
      return restored;
    },
    [loadWorkspace],
  );

  const deleteNote = useCallback(
    async (noteId: string) => {
      await deleteNoteWithAttachments(noteId);
      await loadWorkspace(new Date());
    },
    [loadWorkspace],
  );

  const removeAttachment = useCallback(
    async (attachmentId: string) => {
      await deleteAttachment(attachmentId);
      await loadWorkspace(new Date());
    },
    [loadWorkspace],
  );

  return {
    notes,
    attachmentsByNoteId,
    isLoading,
    error,
    createNoteWithAttachments,
    updateNoteWithAttachments,
    toggleCompleted,
    restoreNote,
    deleteNote,
    removeAttachment,
    reload: () => loadWorkspace(new Date()),
  };
}
