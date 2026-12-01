import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { AppShell } from './components/layout/AppShell';
import { NoteDetailModal } from './components/notes/NoteDetailModal';
import { NoteFormModal } from './components/notes/NoteFormModal';
import { ConfirmDialog } from './components/shared/ConfirmDialog';
import { useDeadline } from './hooks/useDeadline';
import { useNotes } from './hooks/useNotes';
import { Archive } from './pages/Archive';
import { MyNotes } from './pages/MyNotes';
import { Overview } from './pages/Overview';
import { Timeline } from './pages/Timeline';
import type { Note, NoteFormValues, PageId } from './types/note';

export function App() {
  const now = useDeadline();
  const {
    notes,
    attachmentsByNoteId,
    isLoading,
    error,
    createNoteWithAttachments,
    updateNoteWithAttachments,
    toggleCompleted,
    restoreNote,
    deleteNote,
  } = useNotes(now);

  const [activePage, setActivePage] = useState<PageId>('overview');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [pendingDeleteNote, setPendingDeleteNote] = useState<Note | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const selectedNote = selectedNoteId
    ? notes.find((n) => n.id === selectedNoteId) ?? null
    : null;

  const workspaceNotes = notes.filter((n) => n.status !== 'archived');
  const timelineCount = workspaceNotes.filter(
    (n) => n.deadline !== null || n.status === 'completed',
  ).length;
  const archiveCount = notes.length - workspaceNotes.length;

  const openNewNoteForm = () => {
    setEditingNote(null);
    setIsFormOpen(true);
  };

  const openEditNoteForm = (note: Note) => {
    setSelectedNoteId(null);
    setEditingNote(note);
    setIsFormOpen(true);
  };

  const handleSaveForm = async (
    values: NoteFormValues,
    filesToAdd: File[],
    attachmentIdsToDelete: string[],
  ) => {
    if (editingNote) {
      await updateNoteWithAttachments(
        editingNote.id,
        values,
        filesToAdd,
        attachmentIdsToDelete,
      );
    } else {
      await createNoteWithAttachments(values, filesToAdd);
    }
  };

  const handleToggleCompleted = async (note: Note) => {
    await toggleCompleted(note.id, note.status !== 'completed');
  };

  const handleRestore = async (note: Note) => {
    await restoreNote(note.id);
    if (selectedNoteId === note.id) {
      setSelectedNoteId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteNote) return;
    setIsDeleting(true);
    try {
      await deleteNote(pendingDeleteNote.id);
      if (selectedNoteId === pendingDeleteNote.id) {
        setSelectedNoteId(null);
      }
      setPendingDeleteNote(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AppShell
      activePage={activePage}
      onNavigate={setActivePage}
      onNewNote={openNewNoteForm}
      counts={{
        workspace: workspaceNotes.length,
        timeline: timelineCount,
        archive: archiveCount,
      }}
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="py-12 text-center text-xs text-slate-500">
          Loading local workspace...
        </div>
      ) : (
        <>
          {activePage === 'overview' && (
            <Overview
              notes={notes}
              attachmentsByNoteId={attachmentsByNoteId}
              now={now}
              onSelectNote={(n) => setSelectedNoteId(n.id)}
              onNavigate={setActivePage}
              onNewNote={openNewNoteForm}
            />
          )}

          {activePage === 'my-notes' && (
            <MyNotes
              notes={notes}
              attachmentsByNoteId={attachmentsByNoteId}
              now={now}
              onNewNote={openNewNoteForm}
              onSelectNote={(n) => setSelectedNoteId(n.id)}
              onEditNote={openEditNoteForm}
              onToggleCompleted={handleToggleCompleted}
              onDeleteNote={setPendingDeleteNote}
            />
          )}

          {activePage === 'timeline' && (
            <Timeline
              notes={notes}
              attachmentsByNoteId={attachmentsByNoteId}
              now={now}
              onSelectNote={(n) => setSelectedNoteId(n.id)}
              onEditNote={openEditNoteForm}
              onToggleCompleted={handleToggleCompleted}
              onDeleteNote={setPendingDeleteNote}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'archive' && (
            <Archive
              notes={notes}
              attachmentsByNoteId={attachmentsByNoteId}
              now={now}
              onSelectNote={(n) => setSelectedNoteId(n.id)}
              onRestoreNote={handleRestore}
              onDeleteNote={setPendingDeleteNote}
            />
          )}
        </>
      )}

      {isFormOpen && (
        <NoteFormModal
          key={editingNote?.id ?? 'new'}
          isOpen={isFormOpen}
          note={editingNote}
          existingAttachments={editingNote ? attachmentsByNoteId[editingNote.id] ?? [] : []}
          now={now}
          onSave={handleSaveForm}
          onClose={() => {
            setIsFormOpen(false);
            setEditingNote(null);
          }}
        />
      )}

      <NoteDetailModal
        note={selectedNote}
        attachments={selectedNote ? attachmentsByNoteId[selectedNote.id] ?? [] : []}
        now={now}
        onClose={() => setSelectedNoteId(null)}
        onEdit={openEditNoteForm}
        onToggleCompleted={handleToggleCompleted}
        onRestore={handleRestore}
        onDelete={setPendingDeleteNote}
      />

      <ConfirmDialog
        isOpen={pendingDeleteNote !== null}
        title="Delete note permanently?"
        description={
          pendingDeleteNote
            ? `Are you sure you want to delete "${pendingDeleteNote.title}" and all of its local attachments? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Note"
        isBusy={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDeleteNote(null)}
      />
    </AppShell>
  );
}

export default App;
