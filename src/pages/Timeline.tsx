import { CalendarClock, ArrowRight } from 'lucide-react';
import { NoteRow } from '../components/notes/NoteRow';
import { EmptyState } from '../components/shared/EmptyState';
import type { AttachmentsByNoteId } from '../hooks/useNotes';
import type { Note, PageId } from '../types/note';
import { getLocalDayDifference } from '../utils/dateUtils';
import { calculateDeadlineUrgency } from '../utils/statusUtils';

interface TimelineProps {
  notes: Note[];
  attachmentsByNoteId: AttachmentsByNoteId;
  now: Date;
  onSelectNote: (note: Note) => void;
  onEditNote: (note: Note) => void;
  onToggleCompleted: (note: Note) => void;
  onDeleteNote: (note: Note) => void;
  onNavigate: (page: PageId) => void;
}

interface TimelineSectionProps {
  title: string;
  subtitle: string;
  notes: Note[];
  attachmentsByNoteId: AttachmentsByNoteId;
  now: Date;
  onSelectNote: (note: Note) => void;
  onEditNote: (note: Note) => void;
  onToggleCompleted: (note: Note) => void;
  onDeleteNote: (note: Note) => void;
}

function TimelineSection({
  title,
  subtitle,
  notes,
  attachmentsByNoteId,
  now,
  onSelectNote,
  onEditNote,
  onToggleCompleted,
  onDeleteNote,
}: TimelineSectionProps) {
  if (notes.length === 0) return null;

  return (
    <section className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
          {title} ({notes.length})
        </h2>
        <span className="text-[11px] text-slate-400">{subtitle}</span>
      </div>
      <div className="space-y-2">
        {notes.map((note) => (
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
    </section>
  );
}

export function Timeline({
  notes,
  attachmentsByNoteId,
  now,
  onSelectNote,
  onEditNote,
  onToggleCompleted,
  onDeleteNote,
  onNavigate,
}: TimelineProps) {
  const workspaceNotes = notes.filter((n) => n.status !== 'archived');
  const undatedActiveCount = workspaceNotes.filter(
    (n) => n.status !== 'completed' && n.deadline === null,
  ).length;

  const sortByDeadlineAsc = (a: Note, b: Note) =>
    (a.deadline ?? '').localeCompare(b.deadline ?? '');

  const dueTodayNotes = workspaceNotes
    .filter(
      (n) =>
        n.status !== 'completed' &&
        n.deadline !== null &&
        getLocalDayDifference(n.deadline, now) === 0,
    )
    .sort(sortByDeadlineAsc);

  const pastExpiredNotes = workspaceNotes
    .filter(
      (n) =>
        n.status !== 'completed' &&
        n.deadline !== null &&
        (getLocalDayDifference(n.deadline, now) ?? 0) < 0,
    )
    .sort(sortByDeadlineAsc);

  const urgentNotes = workspaceNotes
    .filter(
      (n) =>
        n.status !== 'completed' &&
        n.deadline !== null &&
        calculateDeadlineUrgency(n.deadline, now) === 'urgent',
    )
    .sort(sortByDeadlineAsc);

  const upcomingNotes = workspaceNotes
    .filter((n) => {
      if (n.status === 'completed' || !n.deadline) return false;
      const urgency = calculateDeadlineUrgency(n.deadline, now);
      return urgency === 'approaching' || urgency === 'safe';
    })
    .sort(sortByDeadlineAsc);

  const completedNotes = workspaceNotes
    .filter((n) => n.status === 'completed')
    .sort((a, b) => (b.completedAt ?? b.updatedAt) - (a.completedAt ?? a.updatedAt));

  const hasTimelineItems =
    dueTodayNotes.length +
      pastExpiredNotes.length +
      urgentNotes.length +
      upcomingNotes.length +
      completedNotes.length >
    0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Timeline</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Dated and completed notes ordered chronologically. Notes without deadlines stay in My Notes.
        </p>
      </div>

      {!hasTimelineItems ? (
        <EmptyState
          icon={CalendarClock}
          title="No dated or completed notes"
          description="Assign a deadline to a note or mark one completed to view it on the timeline."
          action={
            <button
              type="button"
              onClick={() => onNavigate('my-notes')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Go to My Notes
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          <TimelineSection
            title="Deadlines Today"
            subtitle="Reached today · Expired"
            notes={dueTodayNotes}
            attachmentsByNoteId={attachmentsByNoteId}
            now={now}
            onSelectNote={onSelectNote}
            onEditNote={onEditNote}
            onToggleCompleted={onToggleCompleted}
            onDeleteNote={onDeleteNote}
          />
          <TimelineSection
            title="Urgent"
            subtitle="1–2 days remaining"
            notes={urgentNotes}
            attachmentsByNoteId={attachmentsByNoteId}
            now={now}
            onSelectNote={onSelectNote}
            onEditNote={onEditNote}
            onToggleCompleted={onToggleCompleted}
            onDeleteNote={onDeleteNote}
          />
          <TimelineSection
            title="Upcoming"
            subtitle="Ordered by deadline"
            notes={upcomingNotes}
            attachmentsByNoteId={attachmentsByNoteId}
            now={now}
            onSelectNote={onSelectNote}
            onEditNote={onEditNote}
            onToggleCompleted={onToggleCompleted}
            onDeleteNote={onDeleteNote}
          />
          <TimelineSection
            title="Expired"
            subtitle="Past deadline · Auto-archives after 7 days"
            notes={pastExpiredNotes}
            attachmentsByNoteId={attachmentsByNoteId}
            now={now}
            onSelectNote={onSelectNote}
            onEditNote={onEditNote}
            onToggleCompleted={onToggleCompleted}
            onDeleteNote={onDeleteNote}
          />
          <TimelineSection
            title="Completed"
            subtitle="Auto-archives 7 days after completion"
            notes={completedNotes}
            attachmentsByNoteId={attachmentsByNoteId}
            now={now}
            onSelectNote={onSelectNote}
            onEditNote={onEditNote}
            onToggleCompleted={onToggleCompleted}
            onDeleteNote={onDeleteNote}
          />
        </div>
      )}

      {undatedActiveCount > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 flex items-center justify-between text-xs text-slate-500">
          <span>
            {undatedActiveCount}{' '}
            {undatedActiveCount === 1 ? 'note without a deadline is' : 'notes without deadlines are'}{' '}
            kept outside the timeline.
          </span>
          <button
            type="button"
            onClick={() => onNavigate('my-notes')}
            className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            View in My Notes
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}
