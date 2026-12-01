export type NoteLifecycleStatus = 'active' | 'completed' | 'expired' | 'archived';

export type DeadlineUrgency =
  | 'safe'
  | 'approaching'
  | 'urgent'
  | 'expired'
  | 'no-deadline'
  | 'completed'
  | 'archived';

export type PageId = 'overview' | 'my-notes' | 'timeline' | 'archive';

export interface Note {
  id: string;
  title: string;
  description: string;
  createdAt: number;
  updatedAt: number;
  /** Local calendar date in YYYY-MM-DD format, or null when no deadline is set. */
  deadline: string | null;
  completedAt: number | null;
  status: NoteLifecycleStatus;
  archivedAt: number | null;
  /** Timestamp set when an archived note is restored, giving a fresh 7-day grace period if past-due. */
  restoredAt?: number | null;
}

export interface Attachment {
  id: string;
  noteId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  blob: Blob;
  uploadedAt: number;
}

export type AttachmentSummary = Omit<Attachment, 'blob'>;

export interface NoteFormValues {
  title: string;
  description: string;
  deadline: string | null;
}
