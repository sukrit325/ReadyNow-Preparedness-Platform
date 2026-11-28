const openDb = () => new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open('readynow-offline', 3);
  request.onupgradeneeded = () => {
    if (!request.result.objectStoreNames.contains('resources')) request.result.createObjectStore('resources');
    if (!request.result.objectStoreNames.contains('notes')) request.result.createObjectStore('notes', { keyPath: 'id' });
    if (!request.result.objectStoreNames.contains('offlineKit')) request.result.createObjectStore('offlineKit', { keyPath: 'id' });
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

export async function saveOffline(key: string, value: unknown) {
  const db = await openDb();
  const tx = db.transaction('resources', 'readwrite');
  tx.objectStore('resources').put(value, key);
}
