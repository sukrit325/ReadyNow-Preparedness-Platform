import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  AlertTriangle, ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, CloudOff, Download, Edit3,
  ExternalLink, FileText, Flame, HeartPulse, Lightbulb, MessageCircle, NotebookPen,
  PackageCheck, PawPrint, Pin, Play, Plus, Search, ShieldCheck, Trash2, Wifi, Wind, X, Zap, Droplets,
} from 'lucide-react';
import { deletePocketNote, loadPocketNotes, PocketNote, saveLessonToPocket, savePocketNote } from '../lib/pocket-db';
import { useLanguage } from './i18n';
import { petLessons } from './pet-safety';

const categories=['All','Pet Safety','First Aid','Fire Safety','Earthquakes','Floods','Power Outages','Emergency Communication','Survival Basics'];
type AcademyLessonItem = {
  id: string;
  title: string;
  category: string;
  description: string;
  icon: typeof HeartPulse;
  tone: string;
  time: string;
  steps: readonly string[];
  warning: string;
  source: string;
  sourceUrl: string;
  wiki?: string;
  videoLabel?: string;
  videoUrl?: string;
};
const lessons: AcademyLessonItem[] = [
  ...petLessons,
  {id:'first-aid',title:'First aid: respond with confidence',category:'First Aid',description:'Learn a calm first response for unresponsiveness, severe bleeding and urgent warning signs.',icon:HeartPulse,tone:'terra',time:'10 min',steps:['Check that the scene is safe before approaching.','Check responsiveness and normal breathing.','Call emergency services for serious illness or injury and follow dispatcher instructions.','Give only first aid you know how to provide and monitor the person.'],warning:'Call emergency services immediately for unresponsiveness, abnormal breathing, severe bleeding or stroke signs.',source:'Indian Red Cross first aid guidance',sourceUrl:'https://www.indianredcross.org/ircs/program/FirstAid',wiki:'https://www.wikihow.com/Perform-CPR'},
  {id:'fire',title:'Escape a home fire safely',category:'Fire Safety',description:'Practise two exits, staying low beneath smoke and meeting safely outside.',icon:Flame,tone:'rose',time:'8 min',steps:['Alert everyone and begin the practised escape plan.','Stay low beneath smoke and use the nearest safe exit.','Go directly to the outdoor meeting point.','Call emergency services and tell responders if anyone is missing.'],warning:'Never re-enter a burning building for people, pets or belongings.',source:'Red Cross home fire guidance',sourceUrl:'https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/fire.html',wiki:'https://www.wikihow.com/Escape-from-a-Fire'},
  {id:'earthquake',title:'Drop, Cover and Hold On',category:'Earthquakes',description:'Protect yourself during shaking and check hazards safely afterwards.',icon:Wind,tone:'sage',time:'7 min',steps:['Drop to your hands and knees where you are.','Cover your head and neck under sturdy furniture when available.','Hold on until shaking stops.','Check injuries and immediate hazards, and expect aftershocks.'],warning:'Do not run outside during strong shaking or use lifts.',source:'India NDMA earthquake guidance',sourceUrl:'https://ndma.gov.in/Natural-Hazards/Earthquakes',wiki:'https://www.wikihow.com/Prepare-for-an-Earthquake'},
  {id:'flood',title:'Move early during a flood',category:'Floods',description:'Understand warnings, safer routes and the dangers of moving floodwater.',icon:Droplets,tone:'sky',time:'9 min',steps:['Follow official alerts and prepare to move early.','Use your planned route toward safer higher ground.','Take medicines, identification and your go-bag without delaying.','Avoid floodwater and follow public-health advice when returning.'],warning:'Never walk or drive through moving floodwater.',source:'India NDMA flood guidance',sourceUrl:'https://ndma.gov.in/Natural-Hazards/Floods',wiki:'https://www.wikihow.com/Prepare-for-a-Flood'},
  {id:'power',title:'Stay safe in a power outage',category:'Power Outages',description:'Use safe lighting, protect food and support power-dependent needs.',icon:Zap,tone:'yellow',time:'8 min',steps:['Use flashlights or battery lanterns instead of open flames.','Follow the backup plan for power-dependent medical equipment.','Keep refrigerator and freezer doors closed.','Operate generators only outside, far from openings.'],warning:'Never use a generator, charcoal grill or fuel-burning device indoors.',source:'Red Cross power outage guidance',sourceUrl:'https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/power-outage.html',wiki:'https://www.wikihow.com/Prepare-for-a-Power-Outage'},
  {id:'communication',title:'Build a family communication plan',category:'Emergency Communication',description:'Choose contacts, meeting points and simple messages before networks become busy.',icon:MessageCircle,tone:'cream',time:'6 min',steps:['Choose two out-of-area contacts.','Write down essential phone numbers.','Agree on household meeting points.','Use short text messages and conserve battery when networks are congested.'],warning:'For immediate danger, contact local emergency services instead of relying on family messages.',source:'Red Cross family emergency plan',sourceUrl:'https://www.redcross.org/get-help/how-to-prepare-for-emergencies/make-a-plan.html',wiki:'https://www.wikihow.com/Make-a-Disaster-Plan-for-Your-Family'},
  {id:'kit',title:'Prepare a practical emergency kit',category:'Survival Basics',description:'Build a useful household kit without unnecessary premium products.',icon:PackageCheck,tone:'sage',time:'12 min',steps:['Store safe water and shelf-stable food for household needs.','Add medicines, first-aid supplies and hygiene items.','Pack flashlights, batteries, power banks and communication tools.','Review quantities, expiry dates and household-specific needs regularly.'],warning:'Store medicines and hazardous items safely away from children.',source:'Red Cross survival kit guidance',sourceUrl:'https://www.redcross.org/get-help/how-to-prepare-for-emergencies/survival-kit-supplies.html',wiki:'https://www.wikihow.com/Make-an-Emergency-Kit'},
];
const explore=[
  ['Pet disaster preparedness','Pet Safety','Red Cross','https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/pet-safety.html'],
  ['First aid tips for pet owners','Pet Safety','AVMA','https://www.avma.org/resources-tools/pet-owners/emergencycare/first-aid-tips-pet-owners'],
  ['Disaster preparedness for pets','Pet Safety','ASPCA','https://www.aspca.org/pet-care/general-pet-care/disaster-preparedness'],
  ['First aid reference','First Aid','Indian Red Cross','https://www.indianredcross.org/ircs/program/FirstAid'],
  ['Home fire safety','Fire Safety','Red Cross','https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/fire.html'],
  ['Earthquake preparedness','Earthquakes','India NDMA','https://ndma.gov.in/Natural-Hazards/Earthquakes'],
  ['Flood preparedness','Floods','India NDMA','https://ndma.gov.in/Natural-Hazards/Floods'],
  ['Emergency planning','Emergency Communication','Red Cross','https://www.redcross.org/get-help/how-to-prepare-for-emergencies/make-a-plan.html'],
  ['Make an emergency kit','Survival Basics','wikiHow','https://www.wikihow.com/Make-an-Emergency-Kit'],
] as const;

function Eyebrow({children}:{children:React.ReactNode}){return <span className="eyebrow">{children}</span>}
export function AcademyNav({active}:{active:'academy'|'pocket'|'mythbuster'|'scenarios'|'resources'}){
  const {t}=useLanguage();
  return <nav className="academy-nav">
    <Link className={active==='academy'?'active':''} to="/learn"><BookOpen/>{t('Academy')}</Link>
    <Link className={active==='pocket'?'active':''} to="/pocket-guide"><NotebookPen/>{t('Pocket Guide')}</Link>
    <Link className={active==='mythbuster'?'active':''} to="/mythbuster"><Lightbulb/>{t('MythBuster')}</Link>
    <Link className={active==='scenarios'?'active':''} to="/scenarios"><Play/>{t('Scenarios')}</Link>
    <Link className={active==='resources'?'active':''} to="/resources"><ExternalLink/>{t('Resources')}</Link>
  </nav>;
}

export function Academy(){
  const {t}=useLanguage();
  const [section,setSection]=useState<'Learn'|'Watch'|'Explore'>('Learn');
  const [category,setCategory]=useState('All');
  const [open,setOpen]=useState<typeof lessons[number]|null>(null);
  const [completed,setCompleted]=useState<string[]>(()=>JSON.parse(localStorage.getItem('readynow-completed-lessons')||'[]'));
  const [saved,setSaved]=useState<string[]>([]);
  useEffect(()=>{
    loadPocketNotes().then(notes=>{
      const savedTitles=new Set(notes.filter(n=>n.kind==='saved').map(n=>n.title));
      setSaved(lessons.filter(l=>savedTitles.has(l.title)).map(l=>l.id));
    }).catch(()=>undefined);
  },[]);
  const filtered=lessons.filter(item=>category==='All'||item.category===category);
  const markComplete=(id:string)=>{const next=completed.includes(id)?completed.filter(x=>x!==id):[...completed,id];setCompleted(next);localStorage.setItem('readynow-completed-lessons',JSON.stringify(next))};
  const saveLesson=async(lesson:typeof lessons[number])=>{await saveLessonToPocket(lesson.title,lesson.category,`${lesson.description}\n\n${lesson.steps.map((step,i)=>`${i+1}. ${step}`).join('\n')}\n\nSafety warning: ${lesson.warning}`,lesson.source);setSaved(current=>current.includes(lesson.id)?current:[...current,lesson.id])};
  if(open)return <div className="page-wrap lesson-article academy-lesson"><button className="back-link" onClick={()=>setOpen(null)}><ArrowLeft/>{t('Back to Academy')}</button><header><span className={`lesson-icon ${open.tone}`}><open.icon/></span><Eyebrow>{t(open.category)} · {open.time}</Eyebrow><h1>{open.title}</h1><p>{open.description}</p><div className="lesson-actions"><button className="button secondary" onClick={()=>saveLesson(open)}>{saved.includes(open.id)?<CheckCircle2/>:<Download/>}{saved.includes(open.id)?t('Saved to Pocket Guide'):t('Save to Pocket Guide')}</button><button className="button primary" onClick={()=>markComplete(open.id)}>{completed.includes(open.id)?<CheckCircle2/>:<Check/>}{completed.includes(open.id)?t('Completed'):t('Mark as Completed')}</button></div></header><article><p className="lesson-lead">{open.category==='Pet Safety'?'Educational pet safety guidance—always contact a licensed veterinarian for medical diagnosis or urgent treatment.':'Use these steps as a simple memory aid. Always follow local emergency services and qualified medical guidance for the situation in front of you.'}</p><h2>{t('Step-by-step')}</h2>{open.steps.map((step,index)=><section className="instruction-step" key={step}><span>{index+1}</span><div><h3>{t(['Pause and assess','Protect','Act carefully','Connect and review'][index])}</h3><p>{step}</p></div></section>)}<div className="safety-tip"><AlertTriangle/><div><strong>{t('Important safety warning')}</strong><p>{open.warning}</p></div></div><h2>{t('Watch')}</h2>{open.videoUrl?<a className="video-placeholder video-link-card" href={open.videoUrl} target="_blank" rel="noreferrer"><Play/><div><strong>{open.videoLabel||open.source}</strong><small>{t('Opens verified educational video and reference externally')}</small></div><ExternalLink/></a>:<div className="video-placeholder"><Play/><div><strong>{t('Verified video embed pending')}</strong><p>No video URL is shown until an authoritative source has been reviewed and supplied.</p></div></div>}<h2>{t('Explore more')}</h2><div className="lesson-links">{open.wiki&&<a href={open.wiki} target="_blank" rel="noreferrer"><ExternalLink/><span><strong>Read the related wikiHow guide</strong><small>Opens the original article and requires internet</small></span></a>}<a href={open.sourceUrl} target="_blank" rel="noreferrer"><ShieldCheck/><span><strong>{open.source}</strong><small>Open the verified original reference</small></span></a></div></article></div>;
  return <div className="page-wrap module-page academy-page"><div className="academy-top"><div><Eyebrow>{t('ReadyNow Academy')}</Eyebrow><h1>{t('Learn today. Be ready tomorrow.')}</h1><p>{t('Clear lessons, trusted references and saved knowledge for the moments that matter.')}</p></div><AcademyNav active="academy"/></div><div className="academy-section-tabs">{(['Learn','Watch','Explore'] as const).map(item=><button className={section===item?'active':''} onClick={()=>setSection(item)} key={item}>{item==='Learn'?<BookOpen/>:item==='Watch'?<Play/>:<ExternalLink/>}{t(item)}</button>)}</div><div className="tab-scroll academy-filters">{categories.map(item=><button className={category===item?'active':''} onClick={()=>setCategory(item)} key={item}>{t(item)}</button>)}</div>
  {section==='Learn'&&<div className="academy-learning-grid">{filtered.map(item=><article className="card academy-learning-card" key={item.id}><div className={`academy-card-art ${item.tone}`}><item.icon/><span>{item.time}</span></div><div><Eyebrow>{t(item.category)}</Eyebrow><h2>{item.title}</h2><p>{item.description}</p><div className="academy-card-actions"><button className="button primary" onClick={()=>setOpen(item)}>{t('Start lesson')} <ArrowRight/></button>{completed.includes(item.id)&&<span><CheckCircle2/>{t('Completed')}</span>}</div></div></article>)}</div>}
  {section==='Watch'&&<div className="academy-learning-grid">{filtered.map(item=><article className="card video-card" key={item.id}><div className={`video-card-thumb ${item.tone}`}><item.icon/><span><Play/></span></div><Eyebrow>{t(item.category)}</Eyebrow><h2>{item.title}</h2><p>{item.description}</p>{item.videoUrl?<a className="button secondary" href={item.videoUrl} target="_blank" rel="noreferrer"><Play/>{t('Open verified resource')} <ExternalLink/></a>:<button disabled><Play/>{t('Video link pending verification')}</button>}</article>)}</div>}
  {section==='Explore'&&<div className="academy-learning-grid">{explore.filter(item=>category==='All'||item[1]===category).map(([title,cat,source,url])=><article className="card explore-card" key={title}><div className="explore-source"><ExternalLink/><span data-no-translate>{source}</span></div><Eyebrow>{t(cat)}</Eyebrow><h2>{title}</h2><p>Open the original source for complete guidance. This external resource requires an internet connection.</p><a className="button secondary" href={url} target="_blank" rel="noreferrer">{t('Open original resource')} <ExternalLink/></a></article>)}</div>}</div>;
}

export function PocketGuide(){
  const {t}=useLanguage();
  const [notes,setNotes]=useState<PocketNote[]>([]);
  const [loading,setLoading]=useState(true);
  const [query,setQuery]=useState('');
  const [editor,setEditor]=useState<PocketNote|'new'|null>(null);
  const [view,setView]=useState<PocketNote|null>(null);
  const [online,setOnline]=useState(navigator.onLine);
  useEffect(()=>{loadPocketNotes().then(data=>{setNotes(data);setLoading(false)});const sync=()=>setOnline(navigator.onLine);addEventListener('online',sync);addEventListener('offline',sync);return()=>{removeEventListener('online',sync);removeEventListener('offline',sync)}},[]);
  const filtered=useMemo(()=>notes.filter(note=>(note.title+note.content+note.category).toLowerCase().includes(query.toLowerCase())),[notes,query]);
  const personal=filtered.filter(n=>n.kind==='personal'),quick=filtered.filter(n=>n.kind==='quick'),learning=filtered.filter(n=>n.kind==='saved'),pinned=filtered.filter(n=>n.pinned);
  const persist=async(event:React.FormEvent<HTMLFormElement>)=>{event.preventDefault();const form=new FormData(event.currentTarget);const note:PocketNote={id:editor==='new'?crypto.randomUUID():editor!.id,title:String(form.get('title')),content:String(form.get('content')),category:String(form.get('category')),pinned:editor==='new'?false:editor!.pinned,kind:editor==='new'?'personal':editor!.kind,downloaded:true,updatedAt:new Date().toLocaleString(),source:editor==='new'?undefined:editor!.source};await savePocketNote(note);setNotes(notes.some(n=>n.id===note.id)?notes.map(n=>n.id===note.id?note:n):[note,...notes]);setEditor(null)};
  const togglePin=async(note:PocketNote)=>{const updated={...note,pinned:!note.pinned,updatedAt:new Date().toLocaleString()};await savePocketNote(updated);setNotes(notes.map(n=>n.id===note.id?updated:n));if(view?.id===note.id)setView(updated)};
  const remove=async(note:PocketNote)=>{if(note.kind==='quick'||!confirm(`Delete "${note.title}"?`))return;await deletePocketNote(note.id);setNotes(notes.filter(n=>n.id!==note.id));setView(null)};
  const exportNotes=()=>{const blob=new Blob([JSON.stringify(notes,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='readynow-pocket-guide-backup.json';a.click();URL.revokeObjectURL(a.href)};
  return <div className="page-wrap pocket-page"><div className="academy-top"><div><Eyebrow>{t('Offline emergency notebook')}</Eyebrow><h1>{t('My Pocket Guide')}</h1><p>{t('Your essential information, always within reach.')}</p></div><AcademyNav active="pocket"/></div><div className="pocket-status"><div className={online?'online':'offline'}>{online?<Wifi/>:<CloudOff/>}<span><strong>{t(online?'Online · local notes ready':'Offline · notes available')}</strong><small data-no-translate>{new Date().toLocaleDateString()}</small></span></div><button className="button secondary" onClick={exportNotes}><Download/>{t('Export backup')}</button></div><div className="pocket-tools"><label><Search/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('Search notes and quick guides…')}/></label><button className="button primary" onClick={()=>setEditor('new')}><Plus/>{t('Create New Note')}</button></div>{loading?<div className="pocket-empty">Opening your offline notebook…</div>:<>
    {pinned.length>0&&<PocketSection title="Pinned Notes" eyebrow="Fast access" notes={pinned} onView={setView} onEdit={setEditor} onPin={togglePin}/>}
    <PocketSection title="My Emergency Notes" eyebrow="Personal notes" notes={personal} empty="Create a note for meeting points, medicine reminders or household instructions." onView={setView} onEdit={setEditor} onPin={togglePin}/>
    <PocketSection title="ReadyNow Quick Guides" eyebrow="Downloaded references" notes={quick} onView={setView} onEdit={setEditor} onPin={togglePin}/>
    <PocketSection title="Saved Learning Notes" eyebrow="From ReadyNow Academy" notes={learning} empty="Save an Academy lesson and it will appear here for offline reading." onView={setView} onEdit={setEditor} onPin={togglePin}/>
  </>}
  {editor&&<div className="modal-backdrop"><form className="simple-modal note-editor" onSubmit={persist}><button className="close" type="button" onClick={()=>setEditor(null)}><X/></button><Eyebrow>{t(editor==='new'?'New emergency note':'Edit note')}</Eyebrow><h2>{editor==='new'?t('Write something important'):editor.title}</h2><label>{t('Title')}<input name="title" required defaultValue={editor==='new'?'':editor.title}/></label><label>{t('Category')}<select name="category" defaultValue={editor==='new'?'Personal':editor.category}>{['Personal',...categories.slice(1)].map(x=><option value={x} key={x}>{t(x)}</option>)}</select></label><label>{t('Information')}<textarea name="content" required defaultValue={editor==='new'?'':editor.content} placeholder="Add clear, practical information…"/></label><div className="editor-actions"><button type="button" className="button secondary" onClick={()=>setEditor(null)}>{t('Cancel')}</button><button className="button primary"><Check/>{t('Save note')}</button></div></form></div>}
  {view&&<div className="modal-backdrop"><article className="simple-modal pocket-reader"><button className="close" onClick={()=>setView(null)}><X/></button><Eyebrow>{t(view.category)} · {t('Available offline')}</Eyebrow><h2>{view.title}</h2><p>{view.content}</p>{view.warning&&<div className="safety-tip"><AlertTriangle/><div><strong>{t('Safety warning')}</strong><p>{view.warning}</p></div></div>}{view.source&&<small><ShieldCheck/><span data-no-translate>{view.source}</span></small>}<div className="reader-actions"><button className="button secondary" onClick={()=>togglePin(view)}><Pin/>{t(view.pinned?'Unpin':'Pin note')}</button>{view.kind!=='quick'&&<button className="button secondary" onClick={()=>{setEditor(view);setView(null)}}><Edit3/>{t('Edit')}</button>}{view.kind!=='quick'&&<button className="delete-button" onClick={()=>remove(view)}><Trash2/>{t('Delete')}</button>}</div></article></div>}</div>;
}

function PocketSection({title,eyebrow,notes,empty,onView,onEdit,onPin}:{title:string;eyebrow:string;notes:PocketNote[];empty?:string;onView:(n:PocketNote)=>void;onEdit:(n:PocketNote)=>void;onPin:(n:PocketNote)=>void}){
  const {t}=useLanguage();
  return <section className="pocket-section"><div className="section-heading"><div><Eyebrow>{t(eyebrow)}</Eyebrow><h2>{t(title)}</h2></div><span>{t('{count} saved',{count:notes.length})}</span></div>{notes.length?<div className="pocket-grid">{notes.map(note=><article className="card pocket-card" key={note.id}><button className={`pin-button ${note.pinned?'active':''}`} onClick={()=>onPin(note)} aria-label={t(note.pinned?'Unpin':'Pin note')}><Pin/></button><div className={`pocket-card-icon ${note.kind}`} >{note.kind==='quick'?<ShieldCheck/>:note.kind==='saved'?<BookOpen/>:<FileText/>}</div><Eyebrow>{t(note.category)}</Eyebrow><h3>{note.title}</h3><p>{note.content}</p><div className="pocket-card-meta"><span><CloudOff/>{t('Available offline')}</span><small data-no-translate>{note.updatedAt}</small></div><div className="pocket-card-actions"><button onClick={()=>onView(note)}>{t('Open')} <ArrowRight/></button>{note.kind!=='quick'&&<button onClick={()=>onEdit(note)}><Edit3/>{t('Edit')}</button>}</div></article>)}</div>:<div className="pocket-empty"><NotebookPen/><p>{empty}</p></div>}</section>;
}
