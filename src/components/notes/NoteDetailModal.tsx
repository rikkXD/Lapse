import { useEffect } from 'react';
import {
  ArchiveRestore,
  Calendar,
  CheckCircle2,
  Clock,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { Attachment, Note } from '../../types/note';
import {
  ARCHIVE_GRACE_MS,
  formatDeadlineDate,
  formatShortDate,
  formatTimestamp,
  getLocalStartOfDayTimestamp,
} from '../../utils/dateUtils';
import { getDeadlineCountdownText, getNoteDisplayStatus } from '../../utils/statusUtils';
import { StatusBadge } from '../shared/StatusBadge';
import { AttachmentList } from './AttachmentList';

interface NoteDetailModalProps {
  note: Note | null;
  attachments: Attachment[];
  now: Date;
  onClose: () => void;
  onEdit: (note: Note) => void;
  onToggleCompleted: (note: Note) => void;
  onRestore: (note: Note) => void;
  onDelete: (note: Note) => void;
}

function getArchivalScheduleText(note: Note, now: Date): string | null {
  if (note.status === 'archived') {
    return note.archivedAt ? `Archived on ${formatTimestamp(note.archivedAt)}` : 'Archived';
  }
  if (note.status === 'completed') {
    const anchor = note.completedAt ?? note.updatedAt;
    const archiveAt = anchor + ARCHIVE_GRACE_MS;
    const daysLeft = Math.max(0, Math.ceil((archiveAt - now.getTime()) / (24 * 60 * 60 * 1000)));
    return `Auto-archives ${formatShortDate(archiveAt)} (${daysLeft}d remaining in grace period)`;
  }
  if (note.status === 'expired' && note.deadline) {
    const expTs = getLocalStartOfDayTimestamp(note.deadline);
    if (expTs !== null) {
      const archiveAt = Math.max(expTs, note.restoredAt ?? 0) + ARCHIVE_GRACE_MS;
      const daysLeft = Math.max(0, Math.ceil((archiveAt - now.getTime()) / (24 * 60 * 60 * 1000)));
      return `Auto-archives ${formatShortDate(archiveAt)} (${daysLeft}d remaining in grace period)`;
    }
  }
  return null;
}

export function NoteDetailModal({
  note,
  attachments,
  now,
  onClose,
  onEdit,
  onToggleCompleted,
  onRestore,
  onDelete,
}: NoteDetailModalProps) {
  useEffect(() => {
    if (!note) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [note, onClose]);

  if (!note) return null;

  const displayStatus = getNoteDisplayStatus(note, now);
  const countdown = getDeadlineCountdownText(note, now);
  const archivalInfo = getArchivalScheduleText(note, now);
  const isArchived = note.status === 'archived';
  const isCompleted = note.status === 'completed';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-detail-title"
    >
      <div className="w-full max-w-xl rounded-xl bg-white border border-slate-200 shadow-lg overflow-hidden my-auto">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <StatusBadge status={displayStatus} />
            <span className="text-xs text-slate-500 truncate">{countdown}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div>
            <h2
              id="note-detail-title"
              className={`text-base font-semibold text-slate-900 ${
                isCompleted ? 'line-through text-slate-500' : ''
              }`}
            >
              {note.title}
            </h2>
            {note.description.trim() ? (
              <p className="mt-2 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                {note.description}
              </p>
            ) : (
              <p className="mt-2 text-xs italic text-slate-400">No description provided.</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-lg bg-slate-50 border border-slate-200/80 p-3 text-xs">
            <div className="flex items-center gap-2 text-slate-600">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="text-slate-500">Deadline:</span>
              <span className="font-medium text-slate-800">
                {formatDeadlineDate(note.deadline)}
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="text-slate-500">Created:</span>
              <span className="font-medium text-slate-800">{formatTimestamp(note.createdAt)}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="text-slate-500">Updated:</span>
              <span className="font-medium text-slate-800">{formatTimestamp(note.updatedAt)}</span>
            </div>
            {note.completedAt && (
              <div className="flex items-center gap-2 text-slate-600">
                <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="text-slate-500">Completed:</span>
                <span className="font-medium text-slate-800">
                  {formatTimestamp(note.completedAt)}
                </span>
              </div>
            )}
          </div>

          {archivalInfo && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              {archivalInfo}
            </div>
          )}

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Attachments ({attachments.length})
            </h3>
            {attachments.length > 0 ? (
              <AttachmentList attachments={attachments} readOnly />
            ) : (
              <p className="text-xs text-slate-400">No files attached to this note.</p>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onDelete(note)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>

          <div className="flex items-center gap-2">
            {isArchived ? (
              <button
                type="button"
                onClick={() => onRestore(note)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
              >
                <ArchiveRestore className="w-3.5 h-3.5" />
                Restore to Workspace
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onToggleCompleted(note)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {isCompleted ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reopen
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Completed
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(note)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
