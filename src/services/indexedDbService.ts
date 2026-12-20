import { SyncQueueItem } from '../types/chms';

const DB_NAME = 'buoho_chms_offline_v1';
const DB_VERSION = 1;

export interface HouseholdDraft {
  id: string;
  updatedAt: string;
  step: number;
  enumeratorName: string;
  enumeratorId: string;
  assemblyId: string;
  assemblyName: string;
  data: Record<string, unknown>;
}

const memoryDrafts = new Map<string, HouseholdDraft>();
const memoryQueue = new Map<string, SyncQueueItem>();

function openDatabase(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('household_drafts')) {
          db.createObjectStore('household_drafts', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('sync_queue')) {
          const store = db.createObjectStore('sync_queue', { keyPath: 'id' });
          store.createIndex('by_status', 'status', { unique: false });
          store.createIndex('by_idempotency', 'idempotencyKey', { unique: true });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export const indexedDbService = {
  async saveDraft(draft: HouseholdDraft): Promise<void> {
    memoryDrafts.set(draft.id, draft);
    const db = await openDatabase();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction('household_drafts', 'readwrite');
        tx.objectStore('household_drafts').put(draft);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  },

  async listDrafts(): Promise<HouseholdDraft[]> {
    const db = await openDatabase();
    if (!db) {
      return Array.from(memoryDrafts.values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction('household_drafts', 'readonly');
        const req = tx.objectStore('household_drafts').getAll();
        req.onsuccess = () => {
          const rows = (req.result as HouseholdDraft[]) || [];
          rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
          resolve(rows);
        };
        req.onerror = () => resolve(Array.from(memoryDrafts.values()));
      } catch {
        resolve(Array.from(memoryDrafts.values()));
      }
    });
  },

  async deleteDraft(id: string): Promise<void> {
    memoryDrafts.delete(id);
    const db = await openDatabase();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction('household_drafts', 'readwrite');
        tx.objectStore('household_drafts').delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  },

  async enqueueSync(item: SyncQueueItem): Promise<void> {
    memoryQueue.set(item.id, item);
    const db = await openDatabase();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction('sync_queue', 'readwrite');
        tx.objectStore('sync_queue').put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  },

  async listQueue(): Promise<SyncQueueItem[]> {
    const db = await openDatabase();
    if (!db) {
      return Array.from(memoryQueue.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction('sync_queue', 'readonly');
        const req = tx.objectStore('sync_queue').getAll();
        req.onsuccess = () => {
          const rows = (req.result as SyncQueueItem[]) || [];
          rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          resolve(rows);
        };
        req.onerror = () => resolve(Array.from(memoryQueue.values()));
      } catch {
        resolve(Array.from(memoryQueue.values()));
      }
    });
  },

  async updateQueueItem(item: SyncQueueItem): Promise<void> {
    memoryQueue.set(item.id, item);
    const db = await openDatabase();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction('sync_queue', 'readwrite');
        tx.objectStore('sync_queue').put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  },

  async removeQueueItem(id: string): Promise<void> {
    memoryQueue.delete(id);
    const db = await openDatabase();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction('sync_queue', 'readwrite');
        tx.objectStore('sync_queue').delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  },
};
