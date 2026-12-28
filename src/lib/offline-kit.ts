import { createExportEnvelope, formatExportJson } from './download';

export type OfflineDownload = {
  id: string;
  title: string;
  size: number;
  updatedAt: string;
  language: string;
  downloadedAt: string;
  status: 'downloaded';
};

export type OfflineDownloadResult = {
  record: OfflineDownload;
  content: string;
  filename: string;
};

const CACHE = 'readynow-downloads-v1';

const openDb = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open('readynow-offline', 3);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains('resources')) r.result.createObjectStore('resources');
      if (!r.result.objectStoreNames.contains('notes')) r.result.createObjectStore('notes', { keyPath: 'id' });
      if (!r.result.objectStoreNames.contains('offlineKit')) r.result.createObjectStore('offlineKit', { keyPath: 'id' });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

const complete = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

export async function loadDownloads(): Promise<OfflineDownload[]> {
  const db = await openDb();
  return new Promise<OfflineDownload[]>((resolve, reject) => {
    const r = db.transaction('offlineKit').objectStore('offlineKit').getAll();
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export async function downloadOfflineResource(
  resource: { id: string; title: string; size: number; language: string },
  data: unknown,
  onProgress?: (value: number) => void,
): Promise<OfflineDownloadResult> {
  onProgress?.(15);
  const savedAt = new Date().toISOString();
  const envelope = createExportEnvelope(`offline-resource-${resource.id}`, resource.language, data, {
    resource: resource.id,
    title: resource.title,
    savedAt,
  });
  const content = formatExportJson(envelope);
  const filename = `readynow-${resource.id}.json`;

  onProgress?.(45);
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(CACHE);
      await cache.put(
        `/offline-data/${resource.id}.json`,
        new Response(content, {
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-ReadyNow-Offline': 'true' },
        }),
      );
    } catch {
      // CacheStorage may be unavailable in restricted/non-secure contexts; IndexedDB and file download still proceed.
    }
  }

  onProgress?.(75);
  const record: OfflineDownload = {
    ...resource,
    updatedAt: new Date().toLocaleDateString(),
    downloadedAt: savedAt,
    status: 'downloaded',
  };
  try {
    const db = await openDb();
    const tx = db.transaction('offlineKit', 'readwrite');
    tx.objectStore('offlineKit').put(record);
    await complete(tx);
  } catch {
    // IndexedDB may be blocked in private contexts; still return the formatted content for download.
  }

  onProgress?.(100);
  dispatchEvent(new CustomEvent('readynow:sync', { detail: 'complete' }));
  return { record, content, filename };
}

export async function removeOfflineResource(id: string): Promise<void> {
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(CACHE);
      await cache.delete(`/offline-data/${id}.json`);
    } catch {
      // Ignore cache deletion failures in restricted contexts.
    }
  }
  const db = await openDb();
  const tx = db.transaction('offlineKit', 'readwrite');
  tx.objectStore('offlineKit').delete(id);
  await complete(tx);
}

export async function storageEstimate() {
  if (!navigator.storage?.estimate) return null;
  const { usage = 0, quota = 0 } = await navigator.storage.estimate();
  return { usage, quota };
}
