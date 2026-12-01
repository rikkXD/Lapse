import { ArrowRight, Calendar, CheckCircle2, Clock, FileText, Paperclip, Plus } from 'lucide-react';
import { OverviewStatCards } from '../components/dashboard/OverviewStatCards';
import { EmptyState } from '../components/shared/EmptyState';
import { StatusBadge } from '../components/shared/StatusBadge';
import type { AttachmentsByNoteId } from '../hooks/useNotes';
import type { Note, PageId } from '../types/note';
import { formatDeadlineDate, formatShortDate } from '../utils/dateUtils';
import {
  calculateDeadlineUrgency,
  getDeadlineCountdownText,
  getNoteDisplayStatus,
} from '../utils/statusUtils';

interface OverviewProps {
  notes: Note[];
  attachmentsByNoteId: AttachmentsByNoteId;
  now: Date;
  onSelectNote: (note: Note) => void;
  onNavigate: (page: PageId) => void;
  onNewNote: () => void;
}

export function Overview({
  notes,
  attachmentsByNoteId,
  now,
  onSelectNote,
  onNavigate,
  onNewNote,
}: OverviewProps) {
  const workspaceNotes = notes.filter((n) => n.status !== 'archived');
  const activeNotes = workspaceNotes.filter(
    (n) =>
      n.status === 'active' &&
      (!n.deadline || calculateDeadlineUrgency(n.deadline, now) !== 'expired'),
  );

  const upcomingNotes = activeNotes
    .filter((n) => n.deadline !== null)
    .sort((a, b) => (a.deadline ?? '').localeCompare(b.deadline ?? ''));

  const urgentNotes = upcomingNotes.filter(
    (n) => calculateDeadlineUrgency(n.deadline, now) === 'urgent',
  );

  const recentlyCompleted = workspaceNotes
    .filter((n) => n.status === 'completed')
    .sort((a, b) => (b.completedAt ?? b.updatedAt) - (a.completedAt ?? a.updatedAt))
    .slice(0, 5);

  const recentlyUpdated = [...workspaceNotes]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Overview</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Snapshot of active notes, approaching deadlines, and recent activity.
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

      <OverviewStatCards
        totalActive={activeNotes.length}
        upcomingDeadlines={upcomingNotes.length}
        urgentCount={urgentNotes.length}
        recentlyCompletedCount={workspaceNotes.filter((n) => n.status === 'completed').length}
      />

      {workspaceNotes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Your workspace is empty"
          description="Create your first note with an optional deadline and file attachments to track urgency and lifecycle automatically."
          action={
            <button
              type="button"
              onClick={onNewNote}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Create first note
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Urgent & Upcoming Deadlines */}
          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Urgent & Upcoming Deadlines
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('timeline')}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Timeline
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            {upcomingNotes.length === 0 ? (
              <p className="px-4 py-6 text-xs text-slate-400">
                No upcoming active deadlines.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {upcomingNotes.slice(0, 6).map((note) => {
                  const status = getNoteDisplayStatus(note, now);
                  const countdown = getDeadlineCountdownText(note, now);
                  const attCount = attachmentsByNoteId[note.id]?.length ?? 0;

                  return (
                    <li key={note.id}>
                      <button
                        type="button"
                        onClick={() => onSelectNote(note)}
                        className="w-full px-4 py-2.5 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 truncate">
                            {note.title}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500 flex items-center gap-2">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              {formatDeadlineDate(note.deadline)} · {countdown}
                            </span>
                            {attCount > 0 && (
                              <span className="inline-flex items-center gap-0.5">
                                <Paperclip className="w-3 h-3" />
                                {attCount}
                              </span>
                            )}
                          </div>
                        </div>
                        <StatusBadge status={status} compact />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Recently Created or Updated */}
          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Recently Created or Updated
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('my-notes')}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                My Notes
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <ul className="divide-y divide-slate-100">
              {recentlyUpdated.map((note) => {
                const status = getNoteDisplayStatus(note, now);
                return (
                  <li key={note.id}>
                    <button
                      type="button"
                      onClick={() => onSelectNote(note)}
                      className="w-full px-4 py-2.5 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-medium truncate ${
                            note.status === 'completed'
                              ? 'line-through text-slate-500'
                              : 'text-slate-900'
                          }`}
                        >
                          {note.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          Updated {formatShortDate(note.updatedAt)}
                        </div>
                      </div>
                      <StatusBadge status={status} compact />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Recently Completed */}
          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden lg:col-span-2">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-900">Recently Completed</h2>
              </div>
              <span className="text-[11px] text-slate-400">
                Moves to Archive 7 days after completion
              </span>
            </div>
            {recentlyCompleted.length === 0 ? (
              <p className="px-4 py-5 text-xs text-slate-400">
                No recently completed notes in the active workspace.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentlyCompleted.map((note) => (
                  <li key={note.id}>
                    <button
                      type="button"
                      onClick={() => onSelectNote(note)}
                      className="w-full px-4 py-2.5 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 opacity-75 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-600 line-through truncate">
                          {note.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          Completed {formatShortDate(note.completedAt)}
                        </div>
                      </div>
                      <StatusBadge status="completed" compact />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
