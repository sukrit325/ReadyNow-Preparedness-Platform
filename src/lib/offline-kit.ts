export type OfflineDownload={id:string;title:string;size:number;updatedAt:string;language:string;downloadedAt:string;status:'downloaded'};
const CACHE='readynow-downloads-v1';
const openDb=()=>new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open('readynow-offline',3);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('resources'))r.result.createObjectStore('resources');if(!r.result.objectStoreNames.contains('notes'))r.result.createObjectStore('notes',{keyPath:'id'});if(!r.result.objectStoreNames.contains('offlineKit'))r.result.createObjectStore('offlineKit',{keyPath:'id'})};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
const complete=(tx:IDBTransaction)=>new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)});

export async function loadDownloads(){
  const db=await openDb();
  return new Promise<OfflineDownload[]>((resolve,reject)=>{const r=db.transaction('offlineKit').objectStore('offlineKit').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
}
export async function downloadOfflineResource(resource:{id:string;title:string;size:number;language:string},data:unknown,onProgress?:(value:number)=>void){
  onProgress?.(15);
  const body=JSON.stringify({resource:resource.id,savedAt:new Date().toISOString(),language:resource.language,data});
  const cache=await caches.open(CACHE); onProgress?.(45);
  await cache.put(`/offline-data/${resource.id}.json`,new Response(body,{headers:{'Content-Type':'application/json','X-ReadyNow-Offline':'true'}})); onProgress?.(75);
  const record:OfflineDownload={...resource,updatedAt:new Date().toLocaleDateString(),downloadedAt:new Date().toISOString(),status:'downloaded'};
  const db=await openDb();const tx=db.transaction('offlineKit','readwrite');tx.objectStore('offlineKit').put(record);await complete(tx);onProgress?.(100);
  dispatchEvent(new CustomEvent('readynow:sync',{detail:'complete'}));return record;
}
export async function removeOfflineResource(id:string){
  const cache=await caches.open(CACHE);await cache.delete(`/offline-data/${id}.json`);
  const db=await openDb();const tx=db.transaction('offlineKit','readwrite');tx.objectStore('offlineKit').delete(id);await complete(tx);
}
export async function storageEstimate(){
  if(!navigator.storage?.estimate)return null;
  const {usage=0,quota=0}=await navigator.storage.estimate();return {usage,quota};
}
