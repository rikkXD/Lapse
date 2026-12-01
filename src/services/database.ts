export const DB_NAME = 'lapse-workspace-db';
export const DB_VERSION = 1;

export const STORE_NAMES = {
  NOTES: 'notes',
  ATTACHMENTS: 'attachments',
} as const;

export type StoreName = (typeof STORE_NAMES)[keyof typeof STORE_NAMES];

let dbPromise: Promise<IDBDatabase> | null = null;

function ensureIndexedDbAvailable(): IDBFactory {
  if (typeof indexedDB === 'undefined') {
    throw new Error('IndexedDB is not supported in this browser environment.');
  }
  return indexedDB;
}

export function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const idb = ensureIndexedDbAvailable();
    const request = idb.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_NAMES.NOTES)) {
        const notesStore = db.createObjectStore(STORE_NAMES.NOTES, { keyPath: 'id' });
        notesStore.createIndex('status', 'status', { unique: false });
        notesStore.createIndex('deadline', 'deadline', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORE_NAMES.ATTACHMENTS)) {
        const attachmentsStore = db.createObjectStore(STORE_NAMES.ATTACHMENTS, {
          keyPath: 'id',
        });
        attachmentsStore.createIndex('noteId', 'noteId', { unique: false });
      }
    };

    request.onsuccess = () => {
      const db = request.result;

      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };

      db.onclose = () => {
        dbPromise = null;
      };

      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open IndexedDB database.'));
    };

    request.onblocked = () => {
      dbPromise = null;
      reject(new Error('IndexedDB open request was blocked.'));
    };
  });

  return dbPromise;
}

export async function closeDatabase(): Promise<void> {
  if (!dbPromise) return;
  try {
    const db = await dbPromise;
    db.close();
  } finally {
    dbPromise = null;
  }
}

export async function deleteDatabase(): Promise<void> {
  await closeDatabase();
  const idb = ensureIndexedDbAvailable();
  await new Promise<void>((resolve, reject) => {
    const req = idb.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('Failed to delete IndexedDB database.'));
    req.onblocked = () => reject(new Error('Delete database request was blocked.'));
  });
}

export function promisifyRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed.'));
  });
}

export async function withTransaction<T>(
  storeNames: StoreName | StoreName[],
  mode: IDBTransactionMode,
  executor: (tx: IDBTransaction) => Promise<T> | T,
): Promise<T> {
  const db = await openDatabase();
  const tx = db.transaction(storeNames, mode);

  const txDone = new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed.'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction was aborted.'));
  });

  const result = await executor(tx);
  await txDone;
  return result;
}
