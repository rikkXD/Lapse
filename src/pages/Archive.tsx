import { Archive as ArchiveIcon } from 'lucide-react';
import { NoteRow } from '../components/notes/NoteRow';
import { EmptyState } from '../components/shared/EmptyState';
import type { AttachmentsByNoteId } from '../hooks/useNotes';
import type { Note } from '../types/note';

interface ArchiveProps {
  notes: Note[];
  attachmentsByNoteId: AttachmentsByNoteId;
  now: Date;
  onSelectNote: (note: Note) => void;
  onRestoreNote: (note: Note) => void;
  onDeleteNote: (note: Note) => void;
}

export function Archive({
  notes,
  attachmentsByNoteId,
  now,
  onSelectNote,
  onRestoreNote,
  onDeleteNote,
}: ArchiveProps) {
  const archivedNotes = notes
    .filter((n) => n.status === 'archived')
    .sort((a, b) => (b.archivedAt ?? b.updatedAt) - (a.archivedAt ?? a.updatedAt));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Archive</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Completed and expired notes move here automatically after seven days. Notes and attachments are never deleted automatically.
        </p>
      </div>

      {archivedNotes.length === 0 ? (
        <EmptyState
          icon={ArchiveIcon}
          title="Archive is empty"
          description="Notes that stay completed or expired for 7 days are preserved here with their attachments and can be restored at any time."
        />
      ) : (
        <div className="space-y-2.5">
          {archivedNotes.map((note) => (
            <NoteRow
              key={note.id}
              note={note}
              attachmentCount={attachmentsByNoteId[note.id]?.length ?? 0}
              now={now}
              onSelect={onSelectNote}
              onRestore={onRestoreNote}
              onDelete={onDeleteNote}
            />
          ))}
        </div>
      )}
    </div>
  );
}
