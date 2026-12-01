import { useState } from 'react';
import { AlertCircle, Download, File as FileIcon, Trash2 } from 'lucide-react';
import {
  downloadAttachment,
  formatFileSize,
  isAttachmentBlobAvailable,
} from '../../services/attachmentService';
import type { Attachment } from '../../types/note';

interface AttachmentListProps {
  attachments: Attachment[];
  onRemove?: (attachmentId: string) => void;
  readOnly?: boolean;
}

export function AttachmentList({
  attachments,
  onRemove,
  readOnly = false,
}: AttachmentListProps) {
  const [downloadErrorId, setDownloadErrorId] = useState<string | null>(null);

  if (attachments.length === 0) {
    return null;
  }

  const handleDownload = (attachment: Attachment) => {
    const ok = downloadAttachment(attachment);
    setDownloadErrorId(ok ? null : attachment.id);
  };

  return (
    <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/60">
      {attachments.map((attachment) => {
        const available = isAttachmentBlobAvailable(attachment);
        const failed = downloadErrorId === attachment.id;

        return (
          <li
            key={attachment.id}
            className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <FileIcon className="w-4 h-4 text-slate-400 shrink-0" />
              <div className="min-w-0">
                <div className="font-medium text-slate-800 truncate">
                  {attachment.fileName}
                </div>
                <div className="text-[11px] text-slate-500 flex items-center gap-2">
                  <span>{formatFileSize(attachment.fileSize)}</span>
                  {(!available || failed) && (
                    <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                      <AlertCircle className="w-3 h-3" />
                      File data unavailable
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleDownload(attachment)}
                disabled={!available}
                title={available ? 'Download attachment' : 'Attachment data unavailable'}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Download className="w-3 h-3" />
                Download
              </button>
              {!readOnly && onRemove && (
                <button
                  type="button"
                  onClick={() => onRemove(attachment.id)}
                  title="Remove attachment"
                  className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
