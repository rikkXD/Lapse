import type { Attachment } from '../types/note';
import { promisifyRequest, STORE_NAMES, withTransaction } from './database';

export function isAttachmentBlobAvailable(attachment: Partial<Attachment>): boolean {
  return (
    typeof Blob !== 'undefined' &&
    attachment.blob instanceof Blob &&
    typeof attachment.blob.size === 'number'
  );
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

export async function addAttachments(noteId: string, files: File[]): Promise<Attachment[]> {
  if (files.length === 0) return [];

  const now = Date.now();
  const records: Attachment[] = files.map((file) => ({
    id: crypto.randomUUID(),
    noteId,
    fileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    fileSize: file.size,
    blob: file,
    uploadedAt: now,
  }));

  await withTransaction(STORE_NAMES.ATTACHMENTS, 'readwrite', async (tx) => {
    const store = tx.objectStore(STORE_NAMES.ATTACHMENTS);
    for (const record of records) {
      await promisifyRequest(store.put(record));
    }
  });

  return records;
}

export async function getAllAttachments(): Promise<Attachment[]> {
  return withTransaction(STORE_NAMES.ATTACHMENTS, 'readonly', (tx) =>
    promisifyRequest<Attachment[]>(tx.objectStore(STORE_NAMES.ATTACHMENTS).getAll()),
  );
}

export async function getAttachmentsByNoteId(noteId: string): Promise<Attachment[]> {
  const items = await withTransaction(STORE_NAMES.ATTACHMENTS, 'readonly', (tx) => {
    const index = tx.objectStore(STORE_NAMES.ATTACHMENTS).index('noteId');
    return promisifyRequest<Attachment[]>(index.getAll(noteId));
  });

  return items.sort((a, b) => a.uploadedAt - b.uploadedAt);
}

export async function getAttachmentById(id: string): Promise<Attachment | undefined> {
  return withTransaction(STORE_NAMES.ATTACHMENTS, 'readonly', (tx) =>
    promisifyRequest<Attachment | undefined>(tx.objectStore(STORE_NAMES.ATTACHMENTS).get(id)),
  );
}

export async function deleteAttachment(id: string): Promise<void> {
  await withTransaction(STORE_NAMES.ATTACHMENTS, 'readwrite', (tx) =>
    promisifyRequest(tx.objectStore(STORE_NAMES.ATTACHMENTS).delete(id)),
  );
}

export async function deleteAttachmentsByNoteId(noteId: string): Promise<void> {
  await withTransaction(STORE_NAMES.ATTACHMENTS, 'readwrite', async (tx) => {
    const store = tx.objectStore(STORE_NAMES.ATTACHMENTS);
    const index = store.index('noteId');
    const keys = await promisifyRequest<IDBValidKey[]>(index.getAllKeys(noteId));
    for (const key of keys) {
      await promisifyRequest(store.delete(key));
    }
  });
}

export function downloadAttachment(attachment: Attachment): boolean {
  if (!isAttachmentBlobAvailable(attachment)) {
    return false;
  }

  const url = URL.createObjectURL(attachment.blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = attachment.fileName || 'attachment';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
