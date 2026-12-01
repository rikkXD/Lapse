import { type FormEvent, useEffect, useState } from 'react';
import { Calendar, Paperclip, Trash2, Upload, X } from 'lucide-react';
import { formatFileSize } from '../../services/attachmentService';
import type { Attachment, Note, NoteFormValues } from '../../types/note';
import { calculateDeadlineUrgency } from '../../utils/statusUtils';
import { StatusBadge } from '../shared/StatusBadge';
import { AttachmentList } from './AttachmentList';

interface NoteFormModalProps {
  isOpen: boolean;
  note: Note | null;
  existingAttachments: Attachment[];
  now: Date;
  onSave: (
    values: NoteFormValues,
    filesToAdd: File[],
    attachmentIdsToDelete: string[],
  ) => Promise<void>;
  onClose: () => void;
}

export function NoteFormModal({
  isOpen,
  note,
  existingAttachments,
  now,
  onSave,
  onClose,
}: NoteFormModalProps) {
  const [title, setTitle] = useState(note?.title ?? '');
  const [description, setDescription] = useState(note?.description ?? '');
  const [deadline, setDeadline] = useState<string>(note?.deadline ?? '');
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [removedAttachmentIds, setRemovedAttachmentIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  const isEditing = note !== null;
  const visibleExistingAttachments = existingAttachments.filter(
    (att) => !removedAttachmentIds.includes(att.id),
  );
  const normalizedDeadline = deadline.trim() ? deadline.trim() : null;
  const previewUrgency = calculateDeadlineUrgency(normalizedDeadline, now);

  const handleFileChange = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setPendingFiles((prev) => [...prev, ...Array.from(files)]);
  };

  const handleRemovePending = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a note title.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onSave(
        {
          title: title.trim(),
          description,
          deadline: normalizedDeadline,
        },
        pendingFiles,
        removedAttachmentIds,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save note.');
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-form-title"
    >
      <div className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-lg overflow-hidden my-auto">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h2 id="note-form-title" className="text-sm font-semibold text-slate-900">
            {isEditing ? 'Edit Note' : 'New Note'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="note-title" className="block text-xs font-medium text-slate-700 mb-1">
              Title <span className="text-rose-500">*</span>
            </label>
            <input
              id="note-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Renew vehicle registration"
              autoFocus
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400"
            />
          </div>

          <div>
            <label
              htmlFor="note-description"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Description
            </label>
            <textarea
              id="note-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional notes, instructions, or context..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400 resize-y"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="note-deadline"
                className="text-xs font-medium text-slate-700 flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Deadline (optional)
              </label>
              <StatusBadge status={previewUrgency} compact />
            </div>
            <div className="flex items-center gap-2">
              <input
                id="note-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400"
              />
              {deadline && (
                <button
                  type="button"
                  onClick={() => setDeadline('')}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Notes dated today or earlier are classified as expired and auto-archive after 7 days.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                Attachments
              </span>
              <label className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Add files
                <input
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    handleFileChange(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            {visibleExistingAttachments.length > 0 && (
              <AttachmentList
                attachments={visibleExistingAttachments}
                onRemove={(attId) =>
                  setRemovedAttachmentIds((prev) => [...prev, attId])
                }
              />
            )}

            {pendingFiles.length > 0 && (
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50">
                {pendingFiles.map((file, idx) => (
                  <li
                    key={`${file.name}-${file.size}-${idx}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-slate-800 truncate block">
                        {file.name}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {formatFileSize(file.size)} · Ready to attach
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemovePending(idx)}
                      className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      aria-label={`Remove ${file.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {visibleExistingAttachments.length === 0 && pendingFiles.length === 0 && (
              <p className="text-xs text-slate-400">
                No files attached. Attachments are stored locally in IndexedDB.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Note'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
