import { useState } from 'react';
import { FileText, Plus, Search } from 'lucide-react';
import { NoteRow } from '../components/notes/NoteRow';
import { EmptyState } from '../components/shared/EmptyState';
import type { AttachmentsByNoteId } from '../hooks/useNotes';
import type { Note } from '../types/note';
import { getNoteDisplayStatus } from '../utils/statusUtils';

type WorkspaceFilter = 'all' | 'active' | 'urgent' | 'expired' | 'completed' | 'no-deadline';

interface MyNotesProps {
  notes: Note[];
  attachmentsByNoteId: AttachmentsByNoteId;
  now: Date;
  onNewNote: () => void;
  onSelectNote: (note: Note) => void;
  onEditNote: (note: Note) => void;
  onToggleCompleted: (note: Note) => void;
  onDeleteNote: (note: Note) => void;
}

export function MyNotes({
  notes,
  attachmentsByNoteId,
  now,
  onNewNote,
  onSelectNote,
  onEditNote,
  onToggleCompleted,
  onDeleteNote,
}: MyNotesProps) {
  const [filter, setFilter] = useState<WorkspaceFilter>('all');
  const [query, setQuery] = useState('');

  const workspaceNotes = notes.filter((n) => n.status !== 'archived');

  const filteredNotes = workspaceNotes
    .filter((note) => {
      const displayStatus = getNoteDisplayStatus(note, now);
      if (filter === 'active') {
        return note.status !== 'completed' && displayStatus !== 'expired';
      }
      if (filter === 'urgent') {
        return displayStatus === 'urgent';
      }
      if (filter === 'expired') {
        return displayStatus === 'expired';
      }
      if (filter === 'completed') {
        return displayStatus === 'completed';
      }
      if (filter === 'no-deadline') {
        return note.status !== 'completed' && note.deadline === null;
      }
      return true;
    })
    .filter((note) => {
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        note.title.toLowerCase().includes(q) ||
        note.description.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      // Keep completed at bottom, otherwise sort by deadline ascending then updatedAt descending
      if (a.status === 'completed' && b.status !== 'completed') return 1;
      if (a.status !== 'completed' && b.status === 'completed') return -1;
      if (a.deadline && b.deadline && a.deadline !== b.deadline) {
        return a.deadline.localeCompare(b.deadline);
      }
      if (a.deadline && !b.deadline) return -1;
      if (!a.deadline && b.deadline) return 1;
      return b.updatedAt - a.updatedAt;
    });

  const filterTabs: { id: WorkspaceFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'active', label: 'Active' },
    { id: 'urgent', label: 'Urgent' },
    { id: 'expired', label: 'Expired' },
    { id: 'completed', label: 'Completed' },
    { id: 'no-deadline', label: 'No Deadline' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">My Notes</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create, edit, attach files, and track completion across active notes.
          </p>
        </div>
        <button
          type="button"
          onClick={onNewNote}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          New Note
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-60">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter notes..."
            className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
          />
        </div>
      </div>

      {filteredNotes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={workspaceNotes.length === 0 ? 'No notes yet' : 'No matching notes'}
          description={
            workspaceNotes.length === 0
              ? 'Add a note with or without a deadline to get started.'
              : 'Try adjusting your filter or search query.'
          }
          action={
            workspaceNotes.length === 0 ? (
              <button
                type="button"
                onClick={onNewNote}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Note
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filteredNotes.map((note) => (
            <NoteRow
              key={note.id}
              note={note}
              attachmentCount={attachmentsByNoteId[note.id]?.length ?? 0}
              now={now}
              onSelect={onSelectNote}
              onEdit={onEditNote}
              onToggleCompleted={onToggleCompleted}
              onDelete={onDeleteNote}
            />
          ))}
        </div>
      )}
    </div>
  );
}
