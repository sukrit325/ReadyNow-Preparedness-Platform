import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  AlertTriangle, ArrowRight, BookOpen, Bot, Check, CheckCircle2, Cloud, CloudOff, Database,
  Download, ExternalLink, FileDown, HardDrive, Image, Info, Languages, LoaderCircle,
  MessageCircle, PackageCheck, PawPrint, RefreshCw, Search, ShieldCheck, Smartphone, Sparkles, Trash2,
  Upload, Users, Wifi, X, Zap,
} from 'lucide-react';
import { downloadOfflineResource, loadDownloads, OfflineDownload, removeOfflineResource, storageEstimate } from '../lib/offline-kit';
import { safeReadLocalStorageJson } from '../lib/download';
import { downloadOfflineKitBundlePdf, downloadOfflineResourcePdf, formatChecklistSections } from '../lib/pdf';
import { guides, loadPocketNotes } from '../lib/pocket-db';
import { academyLessons } from './academy-pocket';
import { mythLibrary, mythQuizQuestions } from './myth-data';
import { defaultContacts, hazardData, initialChecklist, initialMembers } from './phase-one';
import { scenarioLibrary } from './scenario-data';
import { initialPetChecklist, initialPets, petHazardData, petLessons, petQuickGuides } from './pet-safety';
import { useLanguage } from './i18n';

function Eyebrow({children}:{children:React.ReactNode}){return <span className="eyebrow">{children}</span>}
function PageHead({eyebrow,title,text,action}:{eyebrow:string;title:string;text:string;action?:React.ReactNode}){return <header className="page-title phase-head"><div><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{text}</p></div>{action}</header>}

type InstallPrompt=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>};
export function InstallReadyNow(){
  const [prompt,setPrompt]=useState<InstallPrompt|null>(null);
  const [installed,setInstalled]=useState(matchMedia('(display-mode: standalone)').matches);
  useEffect(()=>{const handler=(event:Event)=>{event.preventDefault();setPrompt(event as InstallPrompt)};addEventListener('beforeinstallprompt',handler);addEventListener('appinstalled',()=>setInstalled(true));return()=>removeEventListener('beforeinstallprompt',handler)},[]);
  const install=async()=>{if(!prompt)return;await prompt.prompt();const choice=await prompt.userChoice;if(choice.outcome==='accepted')setInstalled(true);setPrompt(null)};
  const isIos=/iphone|ipad|ipod/i.test(navigator.userAgent);
  return <div className="page-wrap install-page"><PageHead eyebrow="Installable family companion" title="Keep ReadyNow close." text="Install ReadyNow for a focused standalone experience and faster access to your saved emergency information."/><div className="install-layout"><section className="card install-main"><div className="install-preview"><div className="install-phone"><div className="splash-mark"><ShieldCheck/></div><strong>ReadyNow</strong><small>Prepared, together.</small></div><div className="app-icon-preview"><span><ShieldCheck/></span><div><strong>ReadyNow</strong><small>Home screen icon</small></div></div></div><div className="install-copy"><span className={`install-state ${installed?'ready':prompt?'available':'waiting'}`}>{installed?<CheckCircle2/>:prompt?<Download/>:<Info/>}{installed?'Installed on this device':prompt?'Ready to install':'Installation option not currently offered'}</span><h2>Your emergency companion, one tap away.</h2><p>Installed mode removes browser chrome and opens ReadyNow like a native app. Saved information remains in this browser profile.</p><button className="button primary" disabled={installed||!prompt} onClick={install}><Smartphone/>{installed?'ReadyNow is installed':'Install ReadyNow'}</button>{!installed&&!prompt&&<div className="compatibility-note"><Info/><span><strong>{isIos?'Install from Safari':'Use a supported browser'}</strong><small>{isIos?'Tap Share, then choose “Add to Home Screen”.':'Chrome, Edge and other compatible browsers show an install icon when PWA requirements are met. In private browsing, installation may be unavailable.'}</small></span></div>}</div></section><aside className="card install-steps"><Eyebrow>Installation guide</Eyebrow><h2>Three simple steps</h2>{[['1','Open ReadyNow in a compatible browser.'],['2',isIos?'Use Share → Add to Home Screen.':'Choose Install ReadyNow or the browser install icon.'],['3','Open the new ReadyNow icon from your home screen.']].map(([number,text])=><div key={number}><span>{number}</span><p>{text}</p></div>)}<Link to="/offline-kit" className="button secondary">Prepare the Offline Kit <ArrowRight/></Link></aside></div></div>;
}

const offlineResources=[
  {id:'handbook',title:'Emergency Handbook',description:'Reviewed quick guides for common emergencies.',size:420,icon:BookOpen},
  {id:'family',title:'Family Information',description:'Profiles, photographs and identification details.',size:760,icon:Users},
  {id:'pets',title:'Pet Safety & Profiles',description:'Pet profiles, photos, vet contacts, medical alerts, checklists and guides.',size:480,icon:PawPrint},
  {id:'contacts',title:'Emergency Contacts',description:'Household, veterinary and national emergency contact details.',size:28,icon:Smartphone},
  {id:'academy',title:'Academy Lessons',description:'Saved educational content and safety references.',size:540,icon:Sparkles},
  {id:'checklists',title:'Emergency Checklists',description:'Your current household and pet tasks and completion progress.',size:64,icon:CheckCircle2},
  {id:'pocket',title:'Pocket Guide',description:'Personal notes, saved lessons and quick guides.',size:380,icon:FileDown},
  {id:'myths',title:'MythBuster Content',description:'Reviewed myths, facts and explanations.',size:96,icon:Zap},
] as const;

export function OfflineKit(){
  const [downloads,setDownloads]=useState<OfflineDownload[]>([]);
  const [progress,setProgress]=useState<Record<string,number>>({});
  const [estimate,setEstimate]=useState<{usage:number;quota:number}|null>(null);
  const [busy,setBusy]=useState(false);
  const [offlinePetPreview,setOfflinePetPreview]=useState<{pets:typeof initialPets}|null>(null);
  const {language,t}=useLanguage();
  useEffect(()=>{loadDownloads().then(setDownloads).catch(()=>undefined);storageEstimate().then(setEstimate).catch(()=>undefined)},[]);
  const payload=async(id:string)=>{
    const members=safeReadLocalStorageJson('readynow-members',initialMembers);
    const pets=safeReadLocalStorageJson('readynow-pets',initialPets);
    const petChecklistFlags=safeReadLocalStorageJson('readynow-pet-checklist',initialPetChecklist);
    const householdChecklistFlags=safeReadLocalStorageJson('readynow-checklist',initialChecklist);
    const contacts=safeReadLocalStorageJson('readynow-contacts',defaultContacts);
    if(id==='family')return {
      household:safeReadLocalStorageJson('readynow-household',{name:'The Patel Household',location:'Pune, Maharashtra',type:'Multigenerational home'}),
      members,
    };
    if(id==='pets')return {
      pets,
      checklists:formatChecklistSections(petHazardData,petChecklistFlags),
      guides:petQuickGuides.map(({id:gid,title,category,content,warning,source,updatedAt})=>({id:gid,title,category,content,warning,source,updatedAt})),
      lessons:petLessons.map(({id:lid,title,category,description,time,steps,warning,source,sourceUrl})=>({id:lid,title,category,description,time,steps,warning,source,sourceUrl})),
    };
    if(id==='contacts')return {
      emergency:'112',
      householdContacts:contacts,
      memberContacts:members.map(m=>({name:m.name,relation:m.relation,contact:m.contact})),
      veterinarians:pets.map(p=>({pet:p.name,vetName:p.vetName,vetPhone:p.vetPhone})),
    };
    if(id==='checklists')return {
      household:formatChecklistSections(hazardData,householdChecklistFlags),
      pets:formatChecklistSections(petHazardData,petChecklistFlags),
    };
    if(id==='pocket'){
      const notes=await loadPocketNotes();
      return {
        totalNotes:notes.length,
        notes:notes.map(({id:nid,title,category,kind,pinned,content,warning,source,updatedAt})=>({
          id:nid,
          title,
          category,
          kind,
          pinned,
          content,
          ...(warning?{warning}:{}),
          ...(source?{source}:{}),
          updatedAt,
        })),
      };
    }
    if(id==='handbook')return {
      quickGuides:guides.map(({id:gid,title,category,content,warning,source,updatedAt})=>({id:gid,title,category,content,warning,source,updatedAt})),
      petQuickGuides:petQuickGuides.map(({id:gid,title,category,content,warning,source,updatedAt})=>({id:gid,title,category,content,warning,source,updatedAt})),
    };
    if(id==='academy')return {
      completedLessonIds:safeReadLocalStorageJson<string[]>('readynow-completed-lessons',[]),
      lessons:academyLessons.map(({id:lid,title,category,description,time,steps,warning,source,sourceUrl})=>({id:lid,title,category,description,time,steps,warning,source,sourceUrl})),
      petLessons:petLessons.map(({id:lid,title,category,description,time,steps,warning,source,sourceUrl})=>({id:lid,title,category,description,time,steps,warning,source,sourceUrl})),
      savedPocketLessons:(await loadPocketNotes()).filter(n=>n.kind==='saved').map(({id:nid,title,category,content,source,updatedAt})=>({id:nid,title,category,content,source,updatedAt})),
    };
    return {
      myths:mythLibrary.map(({id:mid,category,statement,fact,source,lessonTitle})=>({id:mid,category,statement,fact,source,lessonTitle})),
      quizQuestions:mythQuizQuestions.map(({id:qid,category,question,options,answerIndex,explanation,lessonTitle})=>({
        id:qid,
        category,
        question,
        options,
        correctOption:options[answerIndex],
        explanation,
        lessonTitle,
      })),
    };
  };
  const openOfflinePets=async()=>{
    try{
      if(typeof caches!=='undefined'){
        const cache=await caches.open('readynow-downloads-v1');
        const res=await cache.match('/offline-data/pets.json');
        if(res){const parsed=await res.json();setOfflinePetPreview({pets:parsed.data?.pets||[]});return;}
      }
    }catch{}
    setOfflinePetPreview({
      pets:safeReadLocalStorageJson('readynow-pets',initialPets),
    });
  };
  const download=async(resource:typeof offlineResources[number],saveFile=true)=>{
    dispatchEvent(new CustomEvent('readynow:sync',{detail:'start'}));
    setProgress(p=>({...p,[resource.id]:5}));
    const data=await payload(resource.id);
    const {record}=await downloadOfflineResource({id:resource.id,title:resource.title,size:resource.size,language},data,value=>setProgress(p=>({...p,[resource.id]:value})));
    setDownloads(current=>[...current.filter(x=>x.id!==record.id),record]);
    setProgress(p=>({...p,[resource.id]:0}));
    if(saveFile)await downloadOfflineResourcePdf(resource.id,resource.title,resource.description,language,data);
    return data;
  };
  const remove=async(id:string)=>{await removeOfflineResource(id);setDownloads(current=>current.filter(x=>x.id!==id))};
  const all=async()=>{
    setBusy(true);
    try{
      const bundle:Record<string,{title:string;description:string;data:unknown}>={};
      for(const resource of offlineResources){
        bundle[resource.id]={
          title:resource.title,
          description:resource.description,
          data:await download(resource,false),
        };
      }
      await downloadOfflineKitBundlePdf(language,bundle);
    }finally{
      setBusy(false);
    }
  };
  const fmt=(kb:number)=>kb>1024?`${(kb/1024).toFixed(1)} MB`:`${kb} KB`;
  return <div className="page-wrap offline-kit-page"><PageHead eyebrow={t('Phase 2 · Offline readiness')} title={t('Emergency Offline Kit')} text={t('Choose exactly what should remain available when the internet disappears.')} action={<button className="button primary" disabled={busy} onClick={all}>{busy?<LoaderCircle className="spin"/>:<Download/>}{busy?t('Preparing kit…'):t('Download Everything')}</button>}/><section className="storage-card card"><div><HardDrive/><span><strong data-no-translate>{fmt(downloads.reduce((sum,item)=>sum+item.size,0))}</strong><small>{estimate?`${(estimate.usage/1048576).toFixed(1)} MB / ${(estimate.quota/1073741824).toFixed(1)} GB`:''}</small></span></div><div className="storage-bar"><i style={{width:`${Math.min(100,downloads.length/offlineResources.length*100)}%`}}/></div><span>{t('{ready} of {total} resources ready · Language: {lang}',{ready:downloads.length,total:offlineResources.length,lang:language.toUpperCase()})}</span></section><div className="offline-resource-list">{offlineResources.map(resource=>{const saved=downloads.find(item=>item.id===resource.id),value=progress[resource.id]||0;return <article className="card offline-resource" key={resource.id}><span className={`download-icon ${saved?'downloaded':''}`}><resource.icon/></span><div><h2>{t(resource.title)}</h2><p>{resource.description}</p><small data-no-translate>{fmt(resource.size)} · {saved?new Date(saved.downloadedAt).toLocaleDateString():t('Not downloaded')}</small>{value>0&&<div className="download-progress"><i style={{'--progress':`${value}%`} as React.CSSProperties}/><span>{value}%</span></div>}</div><span className={`download-status ${saved?'ready':''}`}>{saved?<><CheckCircle2/>{t('Available offline')}</>:<><CloudOff/>{t('Online only')}</>}</span><div className="offline-resource-actions">{resource.id==='pets'&&saved&&<button className="button secondary" onClick={openOfflinePets}><PawPrint/>{t('View saved pet kit')}</button>}{saved?<><button className="button secondary" disabled={value>0} onClick={()=>download(resource)}><Download/>{t('Download')}</button><button className="button secondary" onClick={()=>remove(resource.id)}><Trash2/>{t('Remove Download')}</button></>:<button className="button primary" disabled={value>0} onClick={()=>download(resource)}><Download/>{t('Download')}</button>}</div></article>})}</div>{offlinePetPreview&&<div className="modal-backdrop"><article className="simple-modal pocket-reader" role="dialog" aria-modal="true" aria-label={t('Saved Offline Pet Kit')}><button className="close" onClick={()=>setOfflinePetPreview(null)}><X/></button><span className="eyebrow">{t('Pet Safety & Profiles')} · {t('Available offline')}</span><h2>{t('Saved Offline Pet Kit')}</h2>{offlinePetPreview.pets.map(p=><div className="offline-pet-row" key={p.id}><div className="portrait pet-portrait">{p.photo?<img src={p.photo} alt={p.name}/>:<PawPrint/>}</div><div><strong data-no-translate>{p.name} ({p.breed})</strong><small data-no-translate>{p.vetName} {p.vetPhone} · {p.microchipId}</small><p>{[p.allergies,p.medicalConditions,p.medications].filter(Boolean).join(' · ')}</p></div></div>)}<div className="reader-actions"><Link className="button secondary" to="/missing-pet" onClick={()=>setOfflinePetPreview(null)}><AlertTriangle/>{t('Missing Pet Mode')}</Link><Link className="button primary" to="/pocket-guide" onClick={()=>setOfflinePetPreview(null)}><BookOpen/>{t('Open Pet Guides')}</Link></div></article></div>}<div className="offline-footnote"><Info/><span><strong>External links still need internet.</strong><small>Downloaded ReadyNow content, family information, pet profiles and notes remain local. Linked WHO, NDMA, Red Cross, AVMA, ASPCA, wikiHow and external video pages are not copied.</small></span><Link to="/sync-settings">{t('Synchronization settings')} <ArrowRight/></Link></div></div>;
}

type Passage={title:string;content:string;source:string;url?:string;category:string};
const staticPassages:Passage[]=[
  ...guides.map(guide=>({title:guide.title,content:guide.content,source:guide.source||'ReadyNow reviewed guide',category:guide.category})),
  ...petLessons.map(lesson=>({title:lesson.title,content:`${lesson.description} ${lesson.steps.join(' ')} ${lesson.warning}`,source:lesson.source,url:lesson.sourceUrl,category:'Pet Safety'})),
  ...petHazardData.map(h=>({title:`Pet ${h.label}`,content:`${h.intro} ${h.tasks.join('. ')}`,source:'ReadyNow Pet Emergency Checklists',category:'Pet Safety'})),
  ...scenarioLibrary.flatMap(s=>s.questions.map(q=>({title:`${s.name}: ${q.question}`,content:`${q.recommended} ${q.explanation}`,source:q.reference,category:s.name}))),
  ...mythLibrary.map(m=>({title:`MythBuster: ${m.statement}`,content:m.fact,source:m.source,category:m.category})),
  {title:'Safe drinking water',category:'Survival Basics',content:'Use sealed safe water where possible. If authorities issue a boil-water advisory, follow their exact instructions. Store water in clean food-grade containers and keep it away from chemicals and direct sunlight.',source:'WHO emergency water guidance',url:'https://www.who.int/publications/i/item/9789241549950'},
];
const tokenize=(value:string)=>value.toLowerCase().replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(word=>word.length>2);
const retrieve=(question:string,extra:Passage[])=>{
  const words=tokenize(question);
  return [...staticPassages,...extra]
    .map(p=>{const searchable=`${p.title} ${p.content} ${p.category}`.toLowerCase();return {...p,score:words.reduce((score,word)=>score+(searchable.includes(word)?1:0),0)}})
    .filter(p=>p.score>0).sort((a,b)=>b.score-a.score).slice(0,3);
};

export function LocalReadyBot(){
  const {t}=useLanguage();
  const suggestions=['What should I do during an earthquake?','How do I prepare an emergency kit?','What should I do during a fire?','How do I keep drinking water safe?','What should my family do during an evacuation?'];
  const [messages,setMessages]=useState<{by:'bot'|'you';text:string;sources?:Passage[]}[]>(()=>JSON.parse(localStorage.getItem('readynow-readybot-history')||'[{"by":"bot","text":"Hello. I search only your locally available ReadyNow knowledge and show the passages used for each answer."}]'));
  const [input,setInput]=useState('');
  const [searching,setSearching]=useState(false);
  const [online,setOnline]=useState(navigator.onLine);
  useEffect(()=>{const sync=()=>setOnline(navigator.onLine);addEventListener('online',sync);addEventListener('offline',sync);return()=>{removeEventListener('online',sync);removeEventListener('offline',sync)}},[]);
  useEffect(()=>localStorage.setItem('readynow-readybot-history',JSON.stringify(messages)),[messages]);
  const ask=async(value=input)=>{if(!value.trim()||searching)return;const user={by:'you' as const,text:value};setMessages(current=>[...current,user]);setInput('');setSearching(true);const notes=await loadPocketNotes();const extra=notes.map(note=>({title:note.title,content:note.content,source:note.source||'Your Pocket Guide',category:note.category}));const results=retrieve(value,extra);await new Promise(resolve=>setTimeout(resolve,450));const response=results.length?`From your local ReadyNow library: ${results[0].content}`:'I could not find a sufficiently relevant passage in your downloaded knowledge. Try a more specific question, open the Offline Kit to download guides, or contact qualified emergency services when someone is in immediate danger.';setMessages(current=>[...current,{by:'bot',text:response,sources:results}]);setSearching(false)};
  return <div className="local-bot-page"><aside className="local-bot-sidebar"><div className="bot-character"><Bot/></div><Eyebrow>{t('Local preparedness retrieval')}</Eyebrow><h1>{t('ReadyBot')}</h1><p>{t('A friendly search companion for your downloaded ReadyNow knowledge—not a general AI chatbot.')}</p><div className="rag-flow">{[['1','Your question'],['2','Local search'],['3','Passage retrieval'],['4','Grounded answer']].map(([n,label])=><span key={n}><i>{n}</i>{t(label)}</span>)}</div><div className={`bot-offline-state ${online?'online':'offline'}`}>{online?<Wifi/>:<CloudOff/>}<span><strong>{t(online?'Online, local search active':'Offline search active')}</strong><small>{t('No paid AI API required')}</small></span></div><Link className="button secondary" to="/offline-kit"><Download/>{t('Manage knowledge downloads')}</Link></aside><section className="local-chat"><header><div><strong>{t('Verified guidance search')}</strong><small><Database/>{t('Local library · {count}+ passages',{count:staticPassages.length})}</small></div><button onClick={()=>{setMessages([{by:'bot',text:'History cleared. Ask a preparedness question whenever you are ready.'}]);localStorage.removeItem('readynow-readybot-history')}}>{t('Clear history')}</button></header><div className="local-messages">{messages.map((message,index)=><div className={`local-message ${message.by}`} key={index}>{message.by==='bot'&&<span className="tiny-bot"><Bot/></span>}<div><p>{message.text}</p>{message.sources&&message.sources.length>0&&<div className="retrieved-cards"><small><Search/>{t('Retrieved references')}</small>{message.sources.map(source=><article key={source.title}><strong>{source.title}</strong><p>{source.source}</p>{online&&source.url&&<a href={source.url} target="_blank" rel="noreferrer">{t('Open source')} <ExternalLink/></a>}</article>)}</div>}</div></div>)}{searching&&<div className="searching-knowledge"><LoaderCircle className="spin"/><span><strong>{t('Searching your knowledge library')}</strong><small>{t('Ranking locally saved passages…')}</small></span></div>}{messages.length<=1&&<div className="bot-suggestions"><span>{t('Suggested questions')}</span>{suggestions.map(item=><button onClick={()=>ask(item)} key={item}>{t(item)}<ArrowRight/></button>)}</div>}</div><div className="local-chat-input"><label><input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&ask()} placeholder={t('Ask about emergency preparedness…')}/><button onClick={()=>ask()} disabled={searching}><ArrowRight/></button></label><small><ShieldCheck/>{t('Answers quote local reviewed passages. For immediate danger, contact local emergency services.')}</small></div></section></div>;
}

export function SyncSettings(){
  const [state,setState]=useState<'idle'|'syncing'|'complete'|'offline'>('idle');
  const [last,setLast]=useState(localStorage.getItem('readynow-last-local-sync')||'Not checked yet');
  const check=async()=>{if(!navigator.onLine){setState('offline');return}setState('syncing');dispatchEvent(new CustomEvent('readynow:sync',{detail:'start'}));try{await navigator.serviceWorker?.ready;await new Promise(resolve=>setTimeout(resolve,600));const time=new Date().toLocaleString();localStorage.setItem('readynow-last-local-sync',time);setLast(time);setState('complete');dispatchEvent(new CustomEvent('readynow:sync',{detail:'complete'}))}catch{setState('offline')}};
  return <div className="page-wrap sync-page"><PageHead eyebrow="Offline synchronization" title="Local data and sync" text="Understand what is saved locally and what ReadyNow can—and cannot—synchronize." action={<button className="button primary" onClick={check} disabled={state==='syncing'}>{state==='syncing'?<LoaderCircle className="spin"/>:<RefreshCw/>}Retry synchronization</button>}/><div className="sync-grid"><article className="card sync-status-card"><span className={`sync-orb ${state}`} >{state==='syncing'?<LoaderCircle className="spin"/>:state==='offline'?<CloudOff/>:<CheckCircle2/>}</span><Eyebrow>Current status</Eyebrow><h2>{state==='syncing'?'Checking local stores…':state==='offline'?'Unable to check while offline':'Local data is safe'}</h2><p>{state==='offline'?'Your saved information remains available. Reconnect and retry when convenient.':'IndexedDB, Cache API and the Service Worker are available for local use.'}</p></article><article className="card sync-details"><div><span>Last successful local check</span><strong>{last}</strong></div><div><span>Pending cloud changes</span><strong>0</strong></div><div><span>Failed synchronizations</span><strong>{state==='offline'?'1 local check':'0'}</strong></div></article></div><section className="no-cloud card"><CloudOff/><div><Eyebrow>Transparent by design</Eyebrow><h2>No cloud backend is configured</h2><p>ReadyNow currently synchronizes information only between its local IndexedDB, Cache API and application state on this browser profile. It does not upload family information or imply cross-device cloud synchronization.</p></div><Link className="button secondary" to="/offline-kit">Manage Offline Kit</Link></section><section className="sync-explainer"><h2>What happens when connectivity returns?</h2><div><article><Database/><h3>Local changes remain</h3><p>Notes, family details and checklist updates stay in IndexedDB or local browser storage.</p></article><article><RefreshCw/><h3>Cached routes refresh</h3><p>The service worker can refresh app resources during normal use when the network is available.</p></article><article><Cloud/><h3>Cloud sync stays off</h3><p>No private data leaves the device until a real backend and consent workflow are configured.</p></article></div></section></div>;
}
