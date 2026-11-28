export type PocketNote={
  id:string; title:string; content:string; category:string; pinned:boolean; kind:'personal'|'quick'|'saved';
  updatedAt:string; downloaded:boolean; warning?:string; source?:string;
};

export const guides:PocketNote[]=[
  {id:'guide-earthquake',title:'Earthquake response',category:'Earthquakes',kind:'quick',pinned:false,downloaded:true,updatedAt:'Reviewed June 2025',content:'Drop to your hands and knees. Cover your head and neck under sturdy furniture when available. Hold on until shaking stops. Afterward, check injuries and immediate hazards, expect aftershocks, and follow local authority guidance.',warning:'Do not run outside during strong shaking or use lifts.',source:'India NDMA and USGS earthquake guidance'},
  {id:'guide-fire',title:'Fire response',category:'Fire Safety',kind:'quick',pinned:false,downloaded:true,updatedAt:'Reviewed June 2025',content:'Alert everyone, leave by the nearest safe exit, stay low beneath smoke, and meet at the agreed outdoor point. Call emergency services from outside. Tell responders immediately if anyone is missing.',warning:'Never re-enter a burning building.',source:'Red Cross home fire guidance'},
  {id:'guide-flood',title:'Flood response',category:'Floods',kind:'quick',pinned:false,downloaded:true,updatedAt:'Reviewed June 2025',content:'Follow official warnings and move early when instructed. Go to safer higher ground using a known route. Keep medicines, identification and your go-bag ready. Avoid contaminated food and water after flooding.',warning:'Never walk or drive through moving floodwater.',source:'India NDMA and WHO flood guidance'},
  {id:'guide-first-aid',title:'First-aid basics',category:'First Aid',kind:'quick',pinned:true,downloaded:true,updatedAt:'Reviewed June 2025',content:'Check that the scene is safe. Check responsiveness and normal breathing. Call emergency services for serious illness or injury and follow dispatcher instructions. Give only first aid you know how to provide.',warning:'For unresponsiveness, abnormal breathing, severe bleeding or stroke signs, seek emergency help immediately.',source:'Indian Red Cross first aid guidance'},
  {id:'guide-evacuation',title:'Emergency evacuation',category:'Survival Basics',kind:'quick',pinned:false,downloaded:true,updatedAt:'Reviewed June 2025',content:'Leave early when authorities advise. Take essential medicines, identification, communication devices and a lightweight go-bag without delaying. Use the practised route and meeting place. Help children, older adults, pets and anyone with access needs.',warning:'Do not delay evacuation to collect valuables.',source:'India NDMA preparedness guidance'},
  {id:'guide-communication',title:'Emergency communication',category:'Emergency Communication',kind:'quick',pinned:false,downloaded:true,updatedAt:'Reviewed June 2025',content:'Keep two out-of-area contacts and important numbers written down. Text when networks are congested, keep messages short, and conserve battery. Tell family where you are, whether you are safe, and your next planned check-in.',source:'Red Cross emergency communication guidance'},
  {id:'guide-kit',title:'Emergency kit preparation',category:'Survival Basics',kind:'quick',pinned:false,downloaded:true,updatedAt:'Reviewed June 2025',content:'Store safe water, shelf-stable food, medicines, first-aid supplies, flashlights, batteries, power banks, hygiene items, copies of documents and household-specific supplies. Review quantities, expiry dates and batteries regularly.',source:'India NDMA and Red Cross preparedness guidance'},
  {id:'guide-pet-evacuation',title:'Pet emergency evacuation',category:'Pet Safety',kind:'quick',pinned:false,downloaded:true,updatedAt:'Reviewed June 2025',content:'Keep leashes, harnesses and labelled carriers near your main exit. Pack at least three days of pet food, clean drinking water, prescribed medicines, waste supplies and vaccination records. Never leave pets behind or tethered during floods or fires.',warning:'Do not re-enter an unsafe building; inform emergency responders immediately if a pet is still inside.',source:'Red Cross & AVMA pet preparedness guidance'},
  {id:'guide-pet-first-aid',title:'Pet first-aid essentials',category:'Pet Safety',kind:'quick',pinned:false,downloaded:true,updatedAt:'Reviewed June 2025',content:'Approach an injured animal slowly to prevent fear-induced bites. Apply gentle steady pressure with clean gauze for bleeding, cool overheated pets with room-temperature damp towels (never ice water), and transport in a secure carrier or blanket sling to a veterinarian.',warning:'Never give human pain relievers to pets. General first aid is not a substitute for licensed veterinary care.',source:'AVMA & Indian veterinary welfare guidance'},
];

const openDb=()=>new Promise<IDBDatabase>((resolve,reject)=>{
  const request=indexedDB.open('readynow-offline',3);
  request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('resources'))request.result.createObjectStore('resources');if(!request.result.objectStoreNames.contains('notes'))request.result.createObjectStore('notes',{keyPath:'id'});if(!request.result.objectStoreNames.contains('offlineKit'))request.result.createObjectStore('offlineKit',{keyPath:'id'})};
  request.onsuccess=()=>resolve(request.result); request.onerror=()=>reject(request.error);
});
const done=(tx:IDBTransaction)=>new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)});

export async function loadPocketNotes(){
  const db=await openDb();
  const existing=await new Promise<PocketNote[]>((resolve,reject)=>{const r=db.transaction('notes').objectStore('notes').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  const missing=guides.filter(guide=>!existing.some(note=>note.id===guide.id));
  if(missing.length){const tx=db.transaction('notes','readwrite');missing.forEach(guide=>tx.objectStore('notes').put(guide));await done(tx)}
  return [...existing,...missing];
}
export async function savePocketNote(note:PocketNote){const db=await openDb();const tx=db.transaction('notes','readwrite');tx.objectStore('notes').put(note);await done(tx)}
export async function deletePocketNote(id:string){const db=await openDb();const tx=db.transaction('notes','readwrite');tx.objectStore('notes').delete(id);await done(tx)}
export async function saveLessonToPocket(title:string,category:string,content:string,source:string){
  const note:PocketNote={id:`lesson-${title.toLowerCase().replaceAll(' ','-')}`,title,category,content,source,kind:'saved',pinned:false,downloaded:true,updatedAt:new Date().toLocaleString()};
  await savePocketNote(note); return note;
}
