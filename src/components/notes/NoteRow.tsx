import {
  ArchiveRestore,
  Calendar,
  Check,
  Paperclip,
  Pencil,
  Trash2,
} from 'lucide-react';
import type { Note } from '../../types/note';
import { formatDeadlineDate, formatShortDate } from '../../utils/dateUtils';
import {
  getDeadlineCountdownText,
  getNoteDisplayStatus,
  isNoteDimmed,
} from '../../utils/statusUtils';
import { StatusBadge } from '../shared/StatusBadge';

interface NoteRowProps {
  note: Note;
  attachmentCount: number;
  now: Date;
  onSelect: (note: Note) => void;
  onEdit?: (note: Note) => void;
  onToggleCompleted?: (note: Note) => void;
  onRestore?: (note: Note) => void;
  onDelete: (note: Note) => void;
}

export function NoteRow({
  note,
  attachmentCount,
  now,
  onSelect,
  onEdit,
  onToggleCompleted,
  onRestore,
  onDelete,
}: NoteRowProps) {
  const displayStatus = getNoteDisplayStatus(note, now);
  const countdown = getDeadlineCountdownText(note, now);
  const dimmed = isNoteDimmed(note, now);
  const isCompleted = note.status === 'completed';
  const isArchived = note.status === 'archived';

  return (
    <article
      className={`group rounded-xl border border-slate-200 bg-white px-4 py-3 transition-all hover:border-slate-300 ${
        dimmed ? 'opacity-65 bg-slate-50/80' : ''
      }`}
    >
      <div className="flex items-start gap-3">
        {!isArchived && onToggleCompleted && (
          <button
            type="button"
            onClick={() => onToggleCompleted(note)}
            aria-label={isCompleted ? `Reopen ${note.title}` : `Complete ${note.title}`}
            className={`mt-0.5 w-4.5 h-4.5 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              isCompleted
                ? 'bg-slate-800 border-slate-800 text-white'
                : 'border-slate-300 bg-white hover:border-slate-500'
            }`}
          >
            {isCompleted && <Check className="w-3 h-3" />}
          </button>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelect(note)}
              className={`text-left text-sm font-medium text-slate-900 hover:underline truncate cursor-pointer ${
                isCompleted ? 'line-through text-slate-500' : ''
              }`}
            >
              {note.title}
            </button>
            <div className="flex items-center gap-2 shrink-0">
              <StatusBadge status={displayStatus} compact />
            </div>
          </div>

          {note.description.trim() && (
            <p className="mt-1 text-xs text-slate-500 line-clamp-1">
              {note.description}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3 text-slate-400" />
                {note.deadline ? (
                  <span>
                    {formatDeadlineDate(note.deadline)}
                    {!isArchived && !isCompleted && (
                      <span className="text-slate-400"> · {countdown}</span>
                    )}
                  </span>
                ) : (
                  <span>No deadline</span>
                )}
              </span>

              {attachmentCount > 0 && (
                <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                  <Paperclip className="w-3 h-3 text-slate-400" />
                  {attachmentCount} {attachmentCount === 1 ? 'file' : 'files'}
                </span>
              )}

              {isArchived && note.archivedAt && (
                <span>Archived {formatShortDate(note.archivedAt)}</span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {isArchived && onRestore && (
                <button
                  type="button"
                  onClick={() => onRestore(note)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <ArchiveRestore className="w-3 h-3" />
                  Restore
                </button>
              )}
              {!isArchived && onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(note)}
                  aria-label={`Edit ${note.title}`}
                  className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onDelete(note)}
                aria-label={`Delete ${note.title}`}
                className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
