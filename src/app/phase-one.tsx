import { ChangeEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import {
  Accessibility, AlertTriangle, ArrowLeft, ArrowRight, Backpack, BatteryCharging, Bell, BookOpen, Bot,
  Check, CheckCircle2, ChevronRight, CircleUserRound, CloudOff, Download, Droplets, Edit3, ExternalLink,
  Eye, FileText, Flame, HeartPulse, Home, Info, Languages, Lightbulb, Lock, MapPin, Menu, MessageCircle, NotebookPen,
  PackageCheck, PawPrint, Phone, Play, Plus, Printer, Search, Settings as SettingsIcon, ShieldCheck,
  ShoppingBag, Smartphone, Sparkles, Stethoscope, Trash2, Upload, Users, Volume2, Wifi, Wind, X, Zap,
} from 'lucide-react';
import { usePersistedState } from '../lib/persistence';
import { safeReadLocalStorageJson } from '../lib/download';
import { downloadHouseholdDataPdf, formatChecklistSections, PdfInventoryItem } from '../lib/pdf';
import { loadPocketNotes } from '../lib/pocket-db';
import { AcademyNav } from './academy-pocket';
import { LanguageSelector, useLanguage } from './i18n';
import { DashboardPetCard, HouseholdPetsSection, initialPetChecklist, initialPets, petHazardData, petInventorySeed } from './pet-safety';
import { mythCategories, mythLibrary, mythQuizQuestions } from './myth-data';
import { scenarioLibrary } from './scenario-data';

type Member = {
  id: string; name: string; preferred: string; age: number; relation: string; initials: string;
  photo?: string; description: string; medical: string; access: string; contact: string; clothing?: string;
};

export const initialMembers: Member[] = [
  { id: 'meera', name: 'Meera Patel', preferred: 'Meera', age: 38, relation: 'Household lead', initials: 'MP', description: '165 cm, brown eyes, shoulder-length dark hair', medical: 'Asthma — inhaler stored in go-bag', access: 'No accessibility requirements', contact: 'Arjun Patel · +91 98000 00000', clothing: 'Yellow kurta, blue scarf' },
  { id: 'arjun', name: 'Arjun Patel', preferred: 'Arjun', age: 41, relation: 'Partner', initials: 'AP', description: '178 cm, brown eyes, short dark hair', medical: 'No known medical alerts', access: 'No accessibility requirements', contact: 'Meera Patel · +91 98111 00000', clothing: 'Green shirt, dark trousers' },
  { id: 'nani', name: 'Leela Shah', preferred: 'Nani', age: 72, relation: 'Grandparent', initials: 'LS', description: '158 cm, grey hair, wears glasses', medical: 'Diabetes — medication morning and evening', access: 'Uses a walking cane; needs step-free route', contact: 'Meera Patel · +91 98111 00000', clothing: 'Cream sari, green cardigan' },
  { id: 'aanya', name: 'Aanya Patel', preferred: 'Aanya', age: 9, relation: 'Child', initials: 'AA', description: '132 cm, brown eyes, long dark hair', medical: 'Peanut allergy', access: 'May need calm, simple instructions', contact: 'Meera Patel · +91 98111 00000', clothing: 'Blue school top, grey shorts' },
];

export const hazardData = [
  { id: 'fire', label: 'Fire', icon: Flame, tone: 'terra', intro: 'Prevent fires, plan two exits and practise meeting safely outside.', tasks: ['Test every smoke alarm', 'Choose two exits from each room', 'Pick an outdoor meeting point', 'Practise a family fire drill', 'Store emergency numbers'] },
  { id: 'flood', label: 'Flood', icon: Droplets, tone: 'sky', intro: 'Know higher ground, protect documents and never enter moving water.', tasks: ['Identify the safest higher ground', 'Save the NDMA flood guidance', 'Waterproof important documents', 'Plan an evacuation route', 'Move chemicals above floor level'] },
  { id: 'earthquake', label: 'Earthquake', icon: Wind, tone: 'sage', intro: 'Secure heavy objects and practise Drop, Cover and Hold On.', tasks: ['Secure tall furniture', 'Identify safe cover spots', 'Move heavy objects to lower shelves', 'Practise Drop, Cover and Hold On', 'Keep shoes beside beds'] },
  { id: 'power', label: 'Power outage', icon: Zap, tone: 'yellow', intro: 'Prepare safe light, charged power and a plan for essential equipment.', tasks: ['Charge both power banks', 'Test flashlights', 'List power-dependent medicines', 'Freeze water containers', 'Save the electricity provider number'] },
  { id: 'medical', label: 'Medical emergency', icon: HeartPulse, tone: 'rose', intro: 'Make vital information easy to find and know when to call for help.', tasks: ['Update medical profiles', 'Check first-aid expiry dates', 'Post emergency numbers', 'Learn hands-only CPR', 'List current medicines'] },
  { id: 'general', label: 'Household', icon: Home, tone: 'cream', intro: 'Create a connected plan that everyone can understand and access.', tasks: ['Choose a family meeting point', 'Prepare one go-bag per person', 'Store three days of water', 'Download emergency contacts', 'Review the plan together'] },
];

export const initialChecklist = Object.fromEntries(hazardData.map((hazard, index) => [hazard.id, hazard.tasks.map((_, task) => task < (index % 3) + 1)])) as Record<string, boolean[]>;
const inventorySeed = [
  { id: 1, name: 'Drinking water', category: 'Food and Water', quantity: 9, recommended: 12, unit: 'litres', icon: Droplets },
  { id: 2, name: 'Packaged meals', category: 'Food and Water', quantity: 8, recommended: 12, unit: 'meals', icon: PackageCheck },
  { id: 3, name: 'First-aid kit', category: 'First Aid', quantity: 1, recommended: 1, unit: 'kit', icon: HeartPulse },
  { id: 4, name: 'Flashlights', category: 'Lighting', quantity: 2, recommended: 2, unit: 'lights', icon: Lightbulb },
  { id: 5, name: 'Power banks', category: 'Communication', quantity: 1, recommended: 2, unit: 'charged', icon: BatteryCharging },
  { id: 6, name: 'Hygiene packs', category: 'Hygiene', quantity: 0, recommended: 4, unit: 'packs', icon: Backpack },
];

function Eyebrow({ children }: { children: React.ReactNode }) { return <span className="eyebrow">{children}</span>; }
function PageHead({ eyebrow, title, text, action }: { eyebrow: string; title: string; text: string; action?: React.ReactNode }) {
  return <header className="page-title phase-head"><div><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{text}</p></div>{action}</header>;
}
function initialsFor(name: string) {
  return name.split(/\s+/).filter(Boolean).map(x => x[0]).join('').slice(0, 2).toUpperCase() || '?';
}
function MemberPortrait({ member, large = false }: { member: Member; large?: boolean }) {
  return <div className={`portrait ${large ? 'portrait-large' : ''}`}>{member.photo ? <img src={member.photo} alt="" /> : member.initials}</div>;
}

export function Landing() {
  const features = [
    ['/checklist', CheckCircle2, 'Personal checklists', 'Clear actions tailored to the risks around your home.', 'sage'],
    ['/essentials', Backpack, 'Emergency essentials', 'Know what you have, what is low and what to restock.', 'yellow'],
    ['/family', Users, 'Family safety', 'Private profiles, contacts and care notes in one place.', 'sky'],
    ['/learn', BookOpen, 'ReadyNow Academy', 'Short, trusted lessons that are easy to remember.', 'terra'],
    ['/scenarios', Play, 'Practice scenarios', 'Build confidence through calm, guided decisions.', 'cream'],
    ['/resources', ExternalLink, 'Verified resources', 'Guidance from WHO, Red Cross, NDMA and more.', 'sage'],
  ] as const;
  return <div className="phase-landing">
    <section className="hero phase-hero"><div className="hero-copy"><Eyebrow><i className="pulse-dot" /> Household preparedness, made human</Eyebrow><h1>Prepared for the unexpected.<br/><em>Ready for anything.</em></h1><p>ReadyNow turns emergency preparation into small, thoughtful steps your whole family can understand and complete together.</p><div className="hero-actions"><Link className="button primary" to="/onboarding">Get Started <ArrowRight/></Link><a className="button secondary" href="#features">Explore Features <ChevronRight/></a></div><div className="trust-row"><span><ShieldCheck/>Verified guidance</span><span><Lock/>Private by design</span><span><CloudOff/>Phase 2 offline-ready</span></div></div><div className="hero-scene"><img src="/assets/readynow-home.webp" alt="A family standing outside their cozy home"/><div className="floating-card one"><ShieldCheck/><span><strong>A calmer way to prepare</strong><small>One family step at a time</small></span></div></div></section>
    <section className="intro-band"><Eyebrow>Preparedness starts at home</Eyebrow><h2>Not a dashboard full of warnings.<br/>A caring plan for the people you love.</h2><p>From water and medicine to family contacts and practical lessons, ReadyNow helps you see what matters next without fear or overwhelm.</p></section>
    <section className="feature-intro" id="features"><Eyebrow>Everything in one place</Eyebrow><h2>Practical tools for everyday families.</h2><div className="feature-cards six">{features.map(([to, Icon, label, text, tone]) => <Link to={to} className={`feature-card ${tone}`} key={label}><Icon/><span>{label}</span><h3>{text}</h3><ArrowRight/></Link>)}</div></section>
    <section className="how-section"><div><Eyebrow>How ReadyNow works</Eyebrow><h2>Three gentle steps to a stronger household.</h2><p>There is no perfect plan. Start with what you can do today and let ReadyNow guide what comes next.</p></div><div className="how-list">{[['01','Tell us about home','Your household, needs and local risks shape the plan.'],['02','Take one clear action','Checklists and lessons turn preparation into manageable moments.'],['03','Review together','Keep supplies, contacts and family information current.']].map(x => <article key={x[0]}><span>{x[0]}</span><div><h3>{x[1]}</h3><p>{x[2]}</p></div></article>)}</div></section>
    <section className="family-story"><div className="family-story-art"><img src="/assets/readynow-home.webp" alt="Family home in a peaceful garden"/></div><div><Eyebrow>Made for every generation</Eyebrow><h2>A shared plan that meets everyone where they are.</h2><p>Children, grandparents, caregivers and pets all have different needs. ReadyNow keeps those details clear, private and close at hand.</p><Link className="button secondary" to="/family">Explore family safety <ArrowRight/></Link></div></section>
    <section className="offline-promo"><div><CloudOff/><span><Eyebrow>Coming in Phase 2</Eyebrow><h2>Your essentials, even when the signal disappears.</h2><p>Download plans, guides and family information for offline access.</p></span></div><Link to="/resources" className="button secondary">Explore resources</Link></section>
    <footer className="site-footer"><div><strong>ReadyNow</strong><p>Don’t just prepare. Know what to do.</p></div><nav><Link to="/">About</Link><Link to="/resources">Resources</Link><Link to="/settings">Privacy</Link><a href="mailto:hello@readynow.local">Contact</a></nav><small>Prepared with care for ordinary families.</small></footer>
  </div>;
}

export function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [profile, setProfile] = usePersistedState('readynow-household', { name: 'The Patel Household', members: 4, location: 'Pune, Maharashtra', type: 'Multigenerational home', children: true, elderly: true, pets: true, accessibility: 'Step-free evacuation route', risks: ['Flood', 'Fire', 'Power outage'], mode: 'standard' });
  const navigate = useNavigate();
  const update = (key: string, value: unknown) => setProfile({ ...profile, [key]: value });
  const toggleRisk = (risk: string) => update('risks', profile.risks.includes(risk) ? profile.risks.filter(x => x !== risk) : [...profile.risks, risk]);
  const finishOnboarding = () => {
    try {
      if (!profile.pets) {
        localStorage.setItem('readynow-pets', '[]');
        dispatchEvent(new CustomEvent('readynow:storage', { detail: 'readynow-pets' }));
      } else if (!localStorage.getItem('readynow-pets')) {
        localStorage.setItem('readynow-pets', JSON.stringify(initialPets));
        dispatchEvent(new CustomEvent('readynow:storage', { detail: 'readynow-pets' }));
      }
    } catch {}
    navigate('/dashboard');
  };
  return <div className="onboarding-page"><section className="onboarding-shell"><aside className="onboarding-visual"><Link to="/" className="back-home"><ArrowLeft/> Back home</Link><LanguageSelector/><div className="little-house"><Home/></div><Eyebrow>Your household plan</Eyebrow><h2>Small details create a plan that truly fits.</h2><p>Everything can be changed later in settings.</p><div className="progress-rail">{[1,2,3,4,5].map(n => <span className={n <= step ? 'active' : ''} key={n}><i>{n < step ? <Check/> : n}</i><small>{['Welcome','Household','Needs','Local risks','Experience'][n-1]}</small></span>)}</div></aside><div className="onboarding-form">
      {step === 1 && <><Eyebrow>Welcome to ReadyNow</Eyebrow><h1>Let’s build a calmer plan, together.</h1><p>We’ll ask a few simple questions about your home and the people in it. It takes about three minutes.</p><div className="welcome-illustration"><ShieldCheck/><span><strong>Private by default</strong><small>Your Phase 1 information stays in this browser.</small></span></div></>}
      {step === 2 && <><Eyebrow>About your home</Eyebrow><h1>Tell us about your household.</h1><div className="form-grid"><label>Household name<input value={profile.name} onChange={e => update('name',e.target.value)}/></label><label>Number of family members<input type="number" min="1" value={profile.members} onChange={e => update('members',Number(e.target.value))}/></label><label>General location<div className="input-icon"><MapPin/><input value={profile.location} onChange={e => update('location',e.target.value)}/></div></label><label>Household type<select value={profile.type} onChange={e => update('type',e.target.value)}><option value="Family home">Family home</option><option value="Multigenerational home">Multigenerational home</option><option value="Shared household">Shared household</option><option value="Living alone">Living alone</option></select></label></div></>}
      {step === 3 && <><Eyebrow>Family requirements</Eyebrow><h1>Who should your plan care for?</h1><p>Select everything that applies.</p><div className="select-cards">{[['children',Users,'Children','Include child-friendly instructions'],['elderly',Accessibility,'Elderly members','Medication and mobility reminders'],['pets',PawPrint,'Pets','Pet supplies and evacuation notes']].map(([key,Icon,title,text]) => { const I=Icon as typeof Users; const chosen=profile[key as 'children'|'elderly'|'pets']; return <button className={chosen?'selected':''} onClick={()=>update(key as string,!chosen)} key={key as string}><I/><span><strong>{title as string}</strong><small>{text as string}</small></span>{chosen&&<CheckCircle2/>}</button>})}</div><label>Accessibility or care requirements<textarea value={profile.accessibility} onChange={e=>update('accessibility',e.target.value)} placeholder="Mobility, hearing, vision, communication or medication needs…"/></label></>}
      {step === 4 && <><Eyebrow>Your local risks</Eyebrow><h1>What should your household prepare for?</h1><p>Choose likely local hazards. Your dashboard will prioritize these plans.</p><div className="hazard-select">{[['Flood',Droplets,'sky'],['Fire',Flame,'terra'],['Earthquake',Wind,'sage'],['Power outage',Zap,'yellow'],['Medical emergency',HeartPulse,'rose'],['Severe weather',CloudOff,'cream']].map(([risk,Icon,tone]) => { const I=Icon as typeof Droplets; const selected=profile.risks.includes(risk as string); return <button className={selected?'selected':''} onClick={()=>toggleRisk(risk as string)} key={risk as string}><span className={`category-icon ${tone}`}><I/></span><strong>{risk as string}</strong>{selected&&<CheckCircle2/>}</button>})}</div></>}
      {step === 5 && <><Eyebrow>Choose your experience</Eyebrow><h1>How should ReadyNow feel?</h1><p>Both modes use the same household information. Switch anytime.</p><button className={`experience-card ${profile.mode==='standard'?'selected':''}`} onClick={()=>setProfile({...profile,mode:'standard',largeText:false} as typeof profile)}><Sparkles/><span><strong>Standard Mode</strong><small>Full navigation, visual progress and all family tools.</small></span><CheckCircle2/></button><button className={`experience-card ${profile.mode==='elderly'?'selected':''}`} onClick={()=>setProfile({...profile,mode:'elderly',largeText:true} as typeof profile)}><Accessibility/><span><strong>Elderly Mode</strong><small>Larger type and actions, fewer choices, voice controls and priority contacts.</small></span><CheckCircle2/></button></>}
      <div className="wizard-actions">{step > 1 && <button className="button secondary" onClick={()=>setStep(step-1)}>Back</button>}<button className="skip" onClick={()=>step<5?setStep(step+1):finishOnboarding()}>Skip for now</button><button className="button primary" onClick={()=>step<5?setStep(step+1):finishOnboarding()}>{step<5?'Continue':'Open my dashboard'}<ArrowRight/></button></div>
    </div></section></div>;
}

function ReadinessRing({ value }: { value: number }) {
  const {t} = useLanguage();
  return <div className="readiness-ring" style={{ '--progress': `${value}%` } as React.CSSProperties}><div><strong>{value}%</strong><span>{t('Ready')}</span></div></div>;
}

export function Dashboard() {
  const {t} = useLanguage();
  const [profile] = usePersistedState('readynow-household', { name: 'The Patel Household', mode: 'standard', elderly: true, displayName: 'Meera Patel' });
  const [checklist] = usePersistedState('readynow-checklist', initialChecklist);
  const [speaking, setSpeaking] = useState(false);
  const completed = Object.values(checklist).flat().filter(Boolean).length;
  const total = Object.values(checklist).flat().length;
  const readiness = Math.round(completed / total * 100);
  const elderly = profile.mode === 'elderly';
  const initials = (profile.displayName || 'Meera Patel').split(/\s+/).filter(Boolean).map(x => x[0]).join('').slice(0, 2).toUpperCase() || 'MP';
  const toggleSpeak = () => {
    if (!('speechSynthesis' in window)) return;
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    const text = `${t('Good morning!')} ${profile.name}. ${t('{completed} of {total} preparedness actions complete across your household plans.', { completed, total })}`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };
  return <div className={`page-wrap phase-dashboard ${elderly?'elderly':''}`}><section className="dashboard-greeting"><div><Eyebrow>Monday, 24 June</Eyebrow><h1>Good morning!</h1><p><strong data-no-translate>{profile.name}</strong> {t('is building a safer routine, one thoughtful step at a time.')}</p></div><div className="greeting-actions"><button aria-label={t('Notifications')} onClick={() => document.getElementById('dashboard-reminders')?.scrollIntoView({ behavior: 'smooth' })}><Bell/></button><Link className="avatar" to="/settings" data-no-translate>{initials}</Link></div></section>
    <section className="main-readiness card"><div><Eyebrow>Your Household Readiness</Eyebrow><h2>{readiness > 60 ? 'You’re making steady progress.' : 'Every small step matters.'}</h2><p>{t('{completed} of {total} preparedness actions complete across your household plans.', { completed, total })}</p><Link className="button primary" to="/checklist">{t('View My Checklist')} <ArrowRight/></Link></div><ReadinessRing value={readiness}/><div className="character-orb"><ShieldCheck/><span>Keep going!</span></div></section>
    <section className="quick-actions"><Link to="/family"><Phone/>Emergency Contacts</Link><Link to="/family/meera"><FileText/>Family ID</Link><Link to="/essentials"><Backpack/>My Essentials</Link><Link to="/learn"><BookOpen/>Learn Safety</Link><Link to="/pocket-guide"><NotebookPen/>My Pocket Guide</Link><Link to="/readybot"><Bot/>ReadyBot</Link><Link to="/offline-kit"><CloudOff/>Offline Kit</Link><Link to="/install"><Smartphone/>Install ReadyNow</Link>{elderly&&<button onClick={toggleSpeak}><Volume2/>{t(speaking ? 'Stop reading' : 'Read this page aloud')}</button>}</section>
    <DashboardPetCard/>
    <div className="section-heading"><div><Eyebrow>Preparedness overview</Eyebrow><h2>How your essentials are looking</h2></div><Link to="/essentials">Manage supplies <ArrowRight/></Link></div>
    <section className="overview-grid">{[[Droplets,'Water supplies','9 of 12 litres','Running low','sky'],[PackageCheck,'Food supplies','8 of 12 meals','Running low','yellow'],[HeartPulse,'First-aid supplies','Complete','Ready','terra'],[BatteryCharging,'Emergency equipment','3 of 5 ready','Check soon','sage']].map(([Icon,title,note,status,tone]) => { const I=Icon as typeof Droplets; return <article className="card overview-card" key={title as string}><span className={`product-icon ${tone}`}><I/></span><div><h3>{t(title as string)}</h3><p>{t(note as string)}</p><span className="mini-status">{t(status as string)}</span></div></article>})}</section>
    <section className="dashboard-lower"><article className="card learning-panel"><div className="card-heading"><div><Eyebrow>Continue learning</Eyebrow><h2>Recently viewed</h2></div><Link to="/learn">View Academy</Link></div>{[['First aid essentials',72,'8 min left'],['Safe drinking water',38,'12 min left']].map(([title,value,time]) => <Link to="/learn" className="learning-row" key={title as string}><span className="lesson-thumb"><Play/></span><span><strong>{t(title as string)}</strong><small>{t(time as string)}</small><i><b style={{width:`${value}%`}}/></i></span><ChevronRight/></Link>)}</article>
      <article className="card reminders-panel" id="dashboard-reminders"><Eyebrow>Upcoming reminders</Eyebrow><h2>Two things this week</h2><div><span>25</span><p><strong>Refill Nani’s medicine</strong><small>Tomorrow</small></p></div><div><span>28</span><p><strong>Test both flashlights</strong><small>Friday</small></p></div></article></section>
    <section className="status-row"><Link to="/family"><Users/><span><strong>Family plan</strong><small>4 profiles up to date</small></span><CheckCircle2/></Link><Link to="/offline-kit"><CloudOff/><span><strong>Offline readiness</strong><small>Manage offline resources</small></span><ArrowRight/></Link><Link to="/settings"><ShieldCheck/><span><strong>Privacy</strong><small>Stored in this browser</small></span><CheckCircle2/></Link></section>
  </div>;
}

export function Checklist() {
  const {t}=useLanguage();
  const [searchParams,setSearchParams]=useSearchParams();
  const [section,setSection]=useState<'household'|'pets'>(()=>searchParams.get('tab')==='pets'?'pets':'household');
  const [active,setActive]=useState('fire');
  const [activePet,setActivePet]=useState<string>(petHazardData[0].id);
  const [filter,setFilter]=useState<'All'|'Pending'|'Completed'>('All');
  const [savedFlash,setSavedFlash]=useState(false);
  const [data,setData]=usePersistedState('readynow-checklist',initialChecklist);
  const [petData,setPetData]=usePersistedState('readynow-pet-checklist',initialPetChecklist);

  useEffect(()=>{
    const tab=searchParams.get('tab');
    if(tab==='pets')setSection('pets');
    else if(tab==='household')setSection('household');
  },[searchParams]);

  const switchSection=(next:'household'|'pets')=>{
    setSection(next);
    setSearchParams(next==='pets'?{tab:'pets'}:{});
  };

  const list=section==='pets'?petHazardData:hazardData;
  const activeId=section==='pets'?activePet:active;
  const setActiveId=section==='pets'?setActivePet:setActive;
  const activeStore=section==='pets'?petData:data;
  const setActiveStore=section==='pets'?setPetData:setData;

  const hazard=list.find(x=>x.id===activeId)||list[0];
  const currentFlags=activeStore[hazard.id]||hazard.tasks.map(()=>false);
  const done=currentFlags.filter(Boolean).length;
  const total=Object.values(activeStore).flat().length;
  const allDone=Object.values(activeStore).flat().filter(Boolean).length;
  const toggle=(index:number)=>setActiveStore({...activeStore,[hazard.id]:currentFlags.map((v,i)=>i===index?!v:v)});
  const visible=hazard.tasks.map((task,index)=>({task,index,done:Boolean(currentFlags[index])})).filter(item=>filter==='All'||(filter==='Completed'?item.done:!item.done));
  return <div className="page-wrap module-page"><PageHead eyebrow={section==='pets'?'Pet Safety & Preparedness':'My preparedness plan'} title={section==='pets'?'Pet Emergency Checklists':'My Emergency Checklist'} text={section==='pets'?'Practical emergency readiness steps for every pet in your household.':'Complete practical steps and watch your household readiness grow.'} action={<div className="overall-progress"><strong>{total?Math.round(allDone/total*100):0}%</strong><span>Overall complete</span><i><b style={{width:`${total?Math.round(allDone/total*100):0}%`}}/></i></div>}/><div className="checklist-mode-tabs"><button className={section==='household'?'active':''} onClick={()=>switchSection('household')}><Home/>{t('Household Checklists')}</button><button className={section==='pets'?'active':''} onClick={()=>switchSection('pets')}><PawPrint/>{t('Pet Emergency Checklists')}</button></div><div className="checklist-layout"><aside className="checklist-categories">{list.map(item=>{const flags=activeStore[item.id]||[];return <button className={hazard.id===item.id?'active':''} onClick={()=>setActiveId(item.id)} key={item.id}><span className={`category-icon ${item.tone}`}><item.icon/></span><span><strong>{t(item.label)}</strong><small>{t('{done} of {total}',{done:flags.filter(Boolean).length,total:item.tasks.length})}</small></span><ChevronRight/></button>})}</aside><section className="card checklist-detail"><div className="checklist-hero"><span className={`category-icon ${hazard.tone}`}><hazard.icon/></span><div><Eyebrow>{section==='pets'?'Pet emergency plan':'Personal checklist'}</Eyebrow><h2>{t(hazard.label)}</h2><p>{hazard.intro}</p></div><div className="compact-ring">{Math.round(done/hazard.tasks.length*100)}%</div></div><div className="filter-row">{(['All','Pending','Completed'] as const).map(label=><button className={filter===label?'active':''} onClick={()=>setFilter(label)} key={label}>{t(label)}</button>)}</div><div className="large-task-list">{visible.map(({task,index,done})=><button className={`task ${done?'checked':''}`} onClick={()=>toggle(index)} key={task}><span className="check-box">{done&&<Check/>}</span><span><strong>{task}</strong><small>{t(done?'Completed':section==='pets'?'Recommended for pet safety':'Recommended for your household')}</small></span><ChevronRight/></button>)}</div>{section==='pets'&&<div className="vet-disclaimer"><Info/><small>{t('General preparedness guidance only—always consult a qualified veterinarian for pet medical emergencies.')}</small></div>}<div className="save-row"><span><CheckCircle2/>Progress saves automatically on this device.</span><button className="button primary" onClick={()=>{setSavedFlash(true);setTimeout(()=>setSavedFlash(false),2000)}}>{savedFlash?<><Check/>{t('Saved')}</>:t('Save progress')}</button></div></section></div></div>;
}

export function Essentials() {
  const categories=['All','Food and Water','First Aid','Lighting','Communication','Hygiene','Pet Supplies','Other Supplies'];
  const [searchParams]=useSearchParams();
  const initialCat=searchParams.get('category');
  const [active,setActive]=useState(()=>initialCat&&categories.includes(initialCat)?initialCat:'All');
  const initialSeed=[...inventorySeed.map(({icon:_,...item})=>({...item,expiry:'',notes:'',status:'Auto'})),...petInventorySeed];
  const [stored,setItems]=usePersistedState('readynow-inventory',initialSeed);
  useEffect(()=>{
    try{
      if(!localStorage.getItem('readynow-pet-inventory-seeded')){
        const missing=petInventorySeed.filter(p=>!stored.some(item=>item.id===p.id||(item.category==='Pet Supplies'&&item.name===p.name)));
        if(missing.length)setItems([...stored,...missing]);
        localStorage.setItem('readynow-pet-inventory-seeded','1');
      }
    }catch{}
  },[]);
  const items=stored.map(item=>({...item,expiry:(item as typeof item&{expiry?:string}).expiry||'',notes:(item as typeof item&{notes?:string}).notes||'',status:(item as typeof item&{status?:string}).status||'Auto'}));
  const [editing,setEditing]=useState<(typeof items)[number]|'new'|null>(null);
  const [shopping,setShopping]=useState<(typeof items)[number]|null>(null);
  const [budget,setBudget]=usePersistedState('readynow-budget-shopping',true);
  const {t}=useLanguage();
  const filtered=items.filter(item=>active==='All'||item.category===active);
  const low=items.filter(x=>x.quantity>0&&x.quantity<x.recommended).length, out=items.filter(x=>x.quantity===0).length;
  const adjust=(id:number,amount:number)=>setItems(items.map(item=>item.id===id?{...item,quantity:Math.max(0,item.quantity+amount)}:item));
  const saveItem=(event:React.FormEvent<HTMLFormElement>)=>{event.preventDefault();const form=new FormData(event.currentTarget);const updated={id:editing==='new'?Date.now():editing!.id,name:String(form.get('name')),category:String(form.get('category')),quantity:Number(form.get('quantity')),recommended:Number(form.get('recommended')),unit:String(form.get('unit')||'items'),expiry:String(form.get('expiry')),status:String(form.get('status')),notes:String(form.get('notes'))};setItems(editing==='new'?[...items,updated]:items.map(item=>item.id===updated.id?updated:item));setEditing(null)};
  const removeItem=(id:number)=>{if(confirm('Delete this essential item?')){setItems(items.filter(item=>item.id!==id));setEditing(null)}};
  const resolvedStatus=(item:(typeof items)[number])=>item.status!=='Auto'?item.status:item.quantity===0?'Out of stock':item.quantity<item.recommended?'Running low':'Available';
  const shopLinks=(name:string)=>{const q=encodeURIComponent(name);return [
    ['Blinkit',`https://blinkit.com/s/?q=${q}`,'Fast household essentials'],
    ['Zepto',`https://www.zeptonow.com/search?query=${q}`,'Everyday essentials'],
    ['JioMart',`https://www.jiomart.com/search/${q}`,'Groceries and household supplies'],
    ['BigBasket',`https://www.bigbasket.com/ps/?q=${q}`,'Groceries and bulk options'],
    ['DMart Ready','https://www.dmart.in/','Budget shopping; search after opening'],
    ['Amazon',`https://www.amazon.in/s?k=${q}`,'Additional marketplace option'],
  ]};
  return <div className="page-wrap module-page"><PageHead eyebrow="Household inventory" title="Our Emergency Essentials" text="Keep enough of what matters without overbuying or guessing." action={<button className="button primary" onClick={()=>setEditing('new')}><Plus/>{t('Add Item')}</button>}/><div className="inventory-summary"><div><span>Total tracked</span><strong>{items.length}</strong></div><div><span>Ready</span><strong>{items.length-low-out}</strong></div><div><span>Running low</span><strong>{low}</strong></div><div><span>Out of stock</span><strong>{out}</strong></div></div><div className="essentials-toolbar"><div className="tab-scroll">{categories.map(category=><button className={active===category?'active':''} onClick={()=>setActive(category)} key={category}>{t(category)}</button>)}</div><label className="budget-toggle"><input type="checkbox" checked={budget} onChange={e=>setBudget(e.target.checked)}/><span><strong>Budget-friendly</strong><small>Prioritise essentials, reusable and bulk options</small></span></label></div><div className="inventory-grid">{filtered.map(item=>{const status=resolvedStatus(item);return <article className="card inventory-card phase-item" key={item.id}><button className="item-edit" onClick={()=>setEditing(item)} aria-label={`${t('Edit item')} ${item.name}`}><Edit3/></button><div className={`product-icon ${status==='Available'?'sage':status==='Running low'?'yellow':'rose'}`}><PackageCheck/></div><span className={`stock ${status.toLowerCase().replaceAll(' ','-')}`}>{t(status)}</span><h3>{t(item.name)}</h3><p>{t(item.category)}</p>{item.expiry&&<small className="expiry-line">{t('Expiry: {date}',{date:item.expiry})}</small>}<div className="quantity-line"><span><small>Available</small><strong data-no-translate>{item.quantity} {item.unit}</strong></span><span><small>Recommended</small><strong data-no-translate>{item.recommended} {item.unit}</strong></span></div>{item.notes&&<p className="item-notes" data-no-translate>{item.notes}</p>}<div className="inventory-actions"><div className="quantity-stepper"><button onClick={()=>adjust(item.id,-1)}>−</button><span>{item.quantity}</span><button onClick={()=>adjust(item.id,1)}>+</button></div><button className="restock-button" onClick={()=>setShopping(item)}><ShoppingBag/>{t(status==='Available'?'Shop options':'Restock')}</button></div></article>})}</div><div className="connection-note"><ExternalLink/><span><strong>Choose where to shop</strong><small>ReadyNow opens product searches only. Availability, price and delivery depend on your location and the retailer.</small></span></div>
  {editing&&<div className="modal-backdrop"><form className="simple-modal inventory-editor" onSubmit={saveItem}><button type="button" className="close" onClick={()=>setEditing(null)}><X/></button><Eyebrow>{editing==='new'?t('Add an essential'):t('Edit item')}</Eyebrow><h2>{editing==='new'?t('What would you like to track?'):t('Update {name}',{name:t(editing.name)})}</h2><label>Item name<input name="name" required defaultValue={editing==='new'?'':editing.name}/></label><div className="field-row"><label>Category<select name="category" defaultValue={editing==='new'?'Other Supplies':editing.category}>{categories.slice(1).map(x=><option value={x} key={x}>{t(x)}</option>)}</select></label><label>Inventory status<select name="status" defaultValue={editing==='new'?'Auto':editing.status}><option value="Auto">{t('Auto')}</option><option value="Available">{t('Available')}</option><option value="Running low">{t('Running low')}</option><option value="Out of stock">{t('Out of stock')}</option></select></label></div><div className="field-row three"><label>Available<input name="quantity" type="number" min="0" defaultValue={editing==='new'?1:editing.quantity}/></label><label>Recommended<input name="recommended" type="number" min="1" defaultValue={editing==='new'?2:editing.recommended}/></label><label>Unit<input name="unit" defaultValue={editing==='new'?'items':editing.unit}/></label></div><label>Expiry date<input name="expiry" type="date" defaultValue={editing==='new'?'':editing.expiry}/></label><label>Notes<textarea name="notes" defaultValue={editing==='new'?'':editing.notes} placeholder="Storage location, reusable alternative, or family note…"/></label><div className="editor-actions">{editing!=='new'&&<button type="button" className="delete-button" onClick={()=>removeItem(editing.id)}><Trash2/>Delete item</button>}<button type="button" className="button secondary" onClick={()=>setEditing(null)}>{t('Cancel')}</button><button className="button primary" type="submit"><Check/>{t('Save Changes')}</button></div></form></div>}
  {shopping&&<div className="modal-backdrop"><section className="simple-modal shopping-modal"><button className="close" onClick={()=>setShopping(null)}><X/></button><Eyebrow>Shopping options</Eyebrow><h2>{t('Find {name}',{name:t(shopping.name)})}</h2>{budget&&<div className="budget-note"><Sparkles/><span><strong>Budget-friendly preference is on</strong><small>Compare reusable, essential and economical bulk options where appropriate.</small></span></div>}<div className="shop-options">{shopLinks(shopping.name).map(([platform,url,note],index)=><a className={index===5?'alternative':''} href={url} target="_blank" rel="noreferrer" key={platform}><ShoppingBag/><span><strong>{t('Search on {platform}',{platform})}</strong><small>{note}</small></span><ExternalLink/></a>)}</div><p className="availability-note"><MapPin/>Platform service and product availability vary by location. ReadyNow does not verify live prices or stock.</p></section></div>}</div>;
}

export const defaultContacts = [
  { role: 'Primary contact', name: 'Priya Shah', phone: '+91 98000 00000' },
  { role: 'Secondary contact', name: 'Rohan Patel', phone: '+91 98222 00000' },
  { role: 'Guardian', name: 'Neha Kapoor', phone: '+91 98333 00000' },
];

export function Family() {
  const {t}=useLanguage();
  const [members,setMembers]=usePersistedState<Member[]>('readynow-members',initialMembers);
  const [contacts,setContacts]=usePersistedState('readynow-contacts',defaultContacts);
  const [adding,setAdding]=useState(false);
  const [editingContacts,setEditingContacts]=useState(false);
  const add=(event:React.FormEvent<HTMLFormElement>)=>{event.preventDefault();const f=new FormData(event.currentTarget);const name=String(f.get('name'));setMembers([...members,{id:Date.now().toString(),name,preferred:name.split(' ')[0],age:Number(f.get('age')),relation:String(f.get('relation')),initials:initialsFor(name),description:'Description not added yet',medical:'No medical alerts added',access:'No accessibility requirements added',contact:'Emergency contact not added'}]);setAdding(false)};
  const saveContacts=(event:React.FormEvent<HTMLFormElement>)=>{event.preventDefault();const f=new FormData(event.currentTarget);setContacts(contacts.map((c,i)=>({...c,name:String(f.get(`name-${i}`)||c.name),phone:String(f.get(`phone-${i}`)||c.phone)})));setEditingContacts(false)};
  return <div className="page-wrap module-page"><PageHead eyebrow="Family safety" title="The People Who Matter Most" text="Keep profiles, emergency contacts and care information private and easy to reach." action={<button className="button primary" onClick={()=>setAdding(true)}><Plus/>{t('Add Family Member')}</button>}/><div className="family-phase-layout"><section><div className="family-grid phase-family-grid">{members.map(member=><Link className="card person-card" to={`/family/${member.id}`} key={member.id}><MemberPortrait member={member}/><h3 data-no-translate>{member.name}</h3><p>{t('{age} years · {relation}',{age:member.age,relation:t(member.relation)})}</p><span className="contact-indicator"><Phone/>{t('Emergency details ready')}</span><small className="edit-link"><Edit3/>{t('Edit profile')}</small></Link>)}</div></section><aside><article className="card emergency-contact-card"><Eyebrow>Family Emergency Contacts</Eyebrow><h2>Help is one tap away</h2>{contacts.map(({role,name,phone})=><a href={`tel:${phone.replaceAll(' ','')}`} key={role}><Phone/><span><small>{t(role)}</small><strong data-no-translate>{name}</strong><small data-no-translate>{phone}</small></span></a>)}<button className="text-button" onClick={()=>setEditingContacts(true)}><Edit3/>{t('Manage contacts')}</button></article><Link className="missing-button" to="/missing"><AlertTriangle/><span><strong>{t('Someone Is Missing')}</strong><small>{t('Open private identification details quickly')}</small></span><ChevronRight/></Link><Link className="missing-button missing-pet-link" to="/missing-pet"><PawPrint/><span><strong>{t('Missing Pet Mode')}</strong><small>{t('Open printable pet identification sheets')}</small></span><ChevronRight/></Link></aside></div><HouseholdPetsSection/>{adding&&<div className="modal-backdrop"><form className="simple-modal" onSubmit={add}><button type="button" className="close" onClick={()=>setAdding(false)}><X/></button><Eyebrow>New family profile</Eyebrow><h2>Add someone you care for</h2><label>Full name<input name="name" required/></label><div className="field-row"><label>Age<input name="age" type="number" min="0" required/></label><label>Relationship<select name="relation"><option value="Partner">{t('Partner')}</option><option value="Child">{t('Child')}</option><option value="Grandparent">{t('Grandparent')}</option><option value="Relative">{t('Relative')}</option><option value="Caregiver">{t('Caregiver')}</option></select></label></div><button className="button primary" type="submit">{t('Create profile')}</button></form></div>}{editingContacts&&<div className="modal-backdrop"><form className="simple-modal" onSubmit={saveContacts}><button type="button" className="close" onClick={()=>setEditingContacts(false)}><X/></button><Eyebrow>Family Emergency Contacts</Eyebrow><h2>Manage contacts</h2>{contacts.map((c,i)=><div className="field-row" key={c.role}><label>{t(c.role)}<input name={`name-${i}`} required defaultValue={c.name}/></label><label>Phone<input name={`phone-${i}`} required defaultValue={c.phone}/></label></div>)}<div className="editor-actions"><button type="button" className="button secondary" onClick={()=>setEditingContacts(false)}>{t('Cancel')}</button><button className="button primary" type="submit"><Check/>{t('Save contacts')}</button></div></form></div>}</div>;
}

export function FamilyProfile() {
  const {t}=useLanguage();
  const {memberId}=useParams(); const navigate=useNavigate();
  const [members,setMembers]=usePersistedState<Member[]>('readynow-members',initialMembers);
  const member=members.find(x=>x.id===memberId)||members[0];
  const [draft,setDraft]=useState(member); const [editing,setEditing]=useState(false);
  useEffect(()=>{if(member){setDraft(member);setEditing(false)}},[member?.id]);
  if(!member||!draft)return <div className="page-wrap profile-page"><Link className="back-link" to="/family"><ArrowLeft/>{t('Back to family')}</Link></div>;
  const update=(key:keyof Member,value:string|number)=>setDraft(prev=>prev?{...prev,[key]:value,...(key==='name'?{initials:initialsFor(String(value))}:{})}:prev);
  const upload=(event:ChangeEvent<HTMLInputElement>)=>{const file=event.target.files?.[0];if(file){const reader=new FileReader();reader.onload=()=>update('photo',String(reader.result));reader.readAsDataURL(file)}};
  const save=()=>{
    const normalized={...draft,initials:initialsFor(draft.name)};
    setDraft(normalized);
    setMembers(members.map(x=>x.id===member.id?normalized:x));
    if(member.id==='meera'&&normalized.name.trim()){
      try{
        const hh=JSON.parse(localStorage.getItem('readynow-household')||'{}');
        localStorage.setItem('readynow-household',JSON.stringify({...hh,displayName:normalized.name.trim()}));
        dispatchEvent(new CustomEvent('readynow:storage',{detail:'readynow-household'}));
      }catch{}
    }
    setEditing(false);
  };
  const cancelEdit=()=>{setDraft(member);setEditing(false)};
  const remove=()=>{if(confirm(`Delete ${member.name}'s private profile?`)){setMembers(members.filter(x=>x.id!==member.id));navigate('/family')}};
  return <div className="page-wrap profile-page"><Link className="back-link" to="/family"><ArrowLeft/>{t('Back to family')}</Link><div className="profile-header card"><div className="profile-photo-wrap"><MemberPortrait member={draft} large/>{editing&&<label className="upload-photo"><Upload/>{t('Upload photo')}<input type="file" accept="image/*" onChange={upload}/></label>}</div><div><Eyebrow>Private family ID</Eyebrow>{editing?<><input className="title-input" value={draft.name} onChange={e=>update('name',e.target.value)}/><input value={draft.relation} onChange={e=>update('relation',e.target.value)}/></>:<><h1 data-no-translate>{draft.name}</h1><p>{t('{age} years · {relation}',{age:draft.age,relation:t(draft.relation)})}</p></>}<span className="privacy-pill"><Lock/>{t('Stored only in this browser')}</span></div><div className="profile-actions"><button className="button secondary" onClick={()=>editing?cancelEdit():setEditing(true)}><Edit3/>{t(editing?'Cancel':'Edit Profile')}</button><button className="button primary" onClick={()=>window.print()}><Printer/>{t('Print ID card')}</button></div></div><div className="profile-grid"><section className="card profile-details"><h2>Identification details</h2><ProfileField label="Preferred name" value={draft.preferred} editing={editing} onChange={v=>update('preferred',v)}/><ProfileField label="Age" value={String(draft.age)} editing={editing} onChange={v=>update('age',Number(v))}/><ProfileField label="Physical description" value={draft.description} editing={editing} onChange={v=>update('description',v)}/><ProfileField label="Recent clothing details" value={draft.clothing||''} editing={editing} onChange={v=>update('clothing',v)}/></section><section className="card profile-details"><h2>Health and support</h2><ProfileField label="Important medical alerts" value={draft.medical} editing={editing} onChange={v=>update('medical',v)} alert/><ProfileField label="Accessibility requirements" value={draft.access} editing={editing} onChange={v=>update('access',v)}/><ProfileField label="Emergency contact" value={draft.contact} editing={editing} onChange={v=>update('contact',v)}/></section></div><div className="profile-footer-actions">{editing&&<button className="button primary" onClick={save}><Check/>{t('Save Information')}</button>}<button className="delete-button" onClick={remove}><Trash2/>{t('Delete Profile')}</button><Link className="button secondary" to="/missing"><AlertTriangle/>{t('Open missing-person view')}</Link></div>
    <article className="print-id-card" aria-hidden="true">
      <header className="print-id-brand"><span><ShieldCheck/></span><div><strong>ReadyNow</strong><small>Emergency Family Identification</small></div><i>PRIVATE</i></header>
      <section className="print-id-person">
        <div className="print-id-photo">{draft.photo ? <img src={draft.photo} alt=""/> : <span>{draft.initials}</span>}</div>
        <div><small>FAMILY MEMBER</small><h1>{draft.name}</h1><p><strong>{draft.age} years</strong><i/> {draft.relation}</p><span>Preferred name: {draft.preferred}</span></div>
      </section>
      <section className="print-id-details">
        <div className="print-id-field wide"><span>Physical description</span><strong>{draft.description || 'Not added'}</strong></div>
        <div className="print-id-field wide"><span>Recent clothing details</span><strong>{draft.clothing || 'Not recorded'}</strong></div>
        <div className="print-id-field alert"><span><HeartPulse/> Important medical alerts</span><strong>{draft.medical || 'No medical alerts recorded'}</strong></div>
        <div className="print-id-field"><span><Accessibility/> Accessibility requirements</span><strong>{draft.access || 'No accessibility requirements recorded'}</strong></div>
        <div className="print-id-field contact"><span><Phone/> Emergency contact</span><strong>{draft.contact || 'Not added'}</strong></div>
      </section>
      <footer className="print-id-footer"><div><Lock/><span><strong>Private identification document</strong><small>Share only with authorized emergency responders.</small></span></div><p>ReadyNow · Prepared for the unexpected</p></footer>
    </article>
  </div>;
}
function ProfileField({label,value,editing,onChange,alert=false}:{label:string;value:string;editing:boolean;onChange:(value:string)=>void;alert?:boolean}) { return <label className={`profile-field ${alert?'alert-field':''}`}><span>{label}</span>{editing?<textarea value={value} onChange={e=>onChange(e.target.value)}/>:<strong>{value||'Not added'}</strong>}</label>; }

export function MissingPerson() {
  const {t}=useLanguage();
  const [members]=usePersistedState<Member[]>('readynow-members',initialMembers);
  const [selectedId,setSelectedId]=useState(members[0]?.id);
  const selected=members.find(x=>x.id===selectedId)||members[0];
  if(!selected)return <div className="page-wrap missing-page"><div className="warning-head"><AlertTriangle/><div><Eyebrow>Private emergency view</Eyebrow><h1>Looking for someone?</h1><p>Select a saved family member to prepare identification information for authorized responders.</p></div></div></div>;
  return <div className="page-wrap missing-page"><div className="missing-switcher"><Link className="back-link" to="/family"><ArrowLeft/>{t('Back to family')}</Link><Link className="button secondary" to="/missing-pet"><PawPrint/>{t('Missing Pet Mode')}</Link></div><div className="warning-head"><AlertTriangle/><div><Eyebrow>Private emergency view</Eyebrow><h1>Looking for someone?</h1><p>Select a saved family member to prepare identification information for authorized responders.</p></div></div><div className="missing-layout"><aside className="missing-people">{members.map(member=><button className={selected.id===member.id?'active':''} onClick={()=>setSelectedId(member.id)} key={member.id}><MemberPortrait member={member}/><span><strong data-no-translate>{member.preferred}</strong><small>{t('{age} years',{age:member.age})}</small></span><ChevronRight/></button>)}</aside><section className="missing-detail card"><div className="missing-profile"><MemberPortrait member={selected} large/><div><Eyebrow>Selected profile</Eyebrow><h2 data-no-translate>{selected.name}</h2><p>{t('{age} years · {relation}',{age:selected.age,relation:t(selected.relation)})}</p></div></div><div className="missing-facts"><div><span>Physical description</span><strong data-no-translate>{selected.description}</strong></div><div><span>Recent clothing</span><strong data-no-translate>{selected.clothing||t('Not recorded')}</strong></div><div><span>Communication or access needs</span><strong data-no-translate>{selected.access}</strong></div><div><span>Emergency contact</span><strong data-no-translate>{selected.contact}</strong></div></div><div className="privacy-warning"><Lock/><p><strong>Share only with authorized responders.</strong> ReadyNow does not post or publicly share private family information.</p></div><button className="button primary" onClick={()=>window.print()}><Printer/>{t('Display or print identification sheet')}</button></section></div></div>;
}

const lessons=[['First Aid',HeartPulse,'Simple skills for the moments before help arrives.',6,72,'terra'],['Fire Safety',Flame,'Prevent, escape and regroup safely.',5,44,'rose'],['Earthquake Safety',Wind,'Practise Drop, Cover and Hold On.',4,25,'sage'],['Flood Preparedness',Droplets,'Move early and avoid flood water.',5,60,'sky'],['Food and Water Safety',PackageCheck,'Store, inspect and use supplies safely.',4,38,'yellow'],['Emergency Communication',MessageCircle,'Make a plan when networks are busy.',3,10,'cream'],['Mental Preparedness',Sparkles,'Stay grounded and support one another.',4,20,'sage']] as const;
export function Academy() {
  const [open,setOpen]=useState<string|null>(null);
  if(open){const lesson=lessons.find(x=>x[0]===open)!;const Icon=lesson[1];return <div className="page-wrap lesson-article"><button className="back-link" onClick={()=>setOpen(null)}><ArrowLeft/>Back to Academy</button><header><span className={`lesson-icon ${lesson[5]}`}><Icon/></span><Eyebrow>ReadyNow Academy · {lesson[3]} lessons</Eyebrow><h1>{lesson[0]} essentials</h1><p>Estimated reading time: 8 minutes</p></header><article><p className="lesson-lead">{lesson[2]} Start with these practical instructions and discuss them with everyone at home.</p><h2>Three actions to remember</h2>{['Pause and check for immediate danger before moving.','Use the safest route and follow verified local guidance.','Contact emergency services when someone is in immediate danger.'].map((text,index)=><section className="instruction-step" key={text}><span>{index+1}</span><div><h3>{['Look','Act','Connect'][index]}</h3><p>{text}</p></div></section>)}<div className="safety-tip"><AlertTriangle/><div><strong>Important safety tip</strong><p>Never put yourself in danger to retrieve belongings. People come first.</p></div></div><h2>Verified references</h2><a className="resource-link" href="https://www.redcross.org/get-help/how-to-prepare-for-emergencies.html" target="_blank" rel="noreferrer"><ExternalLink/><span><strong>Red Cross emergency preparedness</strong><small>Read the original guidance</small></span></a><h2>Related lessons</h2><div className="related-lessons"><button onClick={()=>setOpen('Emergency Communication')}>Emergency Communication <ArrowRight/></button><button onClick={()=>setOpen('Mental Preparedness')}>Mental Preparedness <ArrowRight/></button></div></article></div>}
  return <div className="page-wrap module-page"><PageHead eyebrow="ReadyNow Academy" title="Learn today. Be ready tomorrow." text="Short illustrated lessons based on trusted emergency guidance." action={<Link className="button secondary" to="/resources">Explore resources</Link>}/><div className="academy-grid">{lessons.map(([name,Icon,text,count,progress,tone])=><article className="card academy-card" key={name}><div className={`lesson-icon ${tone}`}><Icon/></div><Eyebrow>{count} lessons</Eyebrow><h2>{name}</h2><p>{text}</p><div className="academy-progress"><span>{progress}% complete</span><i><b style={{width:`${progress}%`}}/></i></div><button className="button secondary" onClick={()=>setOpen(name)}>Start Learning <ArrowRight/></button></article>)}</div><div className="academy-extras"><Link to="/mythbuster"><Lightbulb/><span><Eyebrow>Interactive learning</Eyebrow><h2>Separate myths from facts</h2><p>Test everyday emergency advice before you trust it.</p></span><ArrowRight/></Link><Link to="/scenarios"><Play/><span><Eyebrow>Practice safely</Eyebrow><h2>Try a guided scenario</h2><p>Make choices and learn from calm feedback.</p></span><ArrowRight/></Link></div></div>;
}

export function MythBuster() {
  const {t}=useLanguage();
  const [category,setCategory]=useState<(typeof mythCategories)[number]>('All');
  const [revealed,setRevealed]=useState<string[]>([mythLibrary[0].id]);
  const [quizIndex,setQuizIndex]=useState(0);
  const [quizAnswers,setQuizAnswers]=useState<Record<string,number>>({});
  const filteredMyths=mythLibrary.filter(m=>category==='All'||m.category===category);
  const cardMyths=category==='All'?filteredMyths.slice(1):filteredMyths;
  const allShownRevealed=cardMyths.length>0&&cardMyths.every(m=>revealed.includes(m.id));
  const toggleAll=()=>{if(allShownRevealed){setRevealed([mythLibrary[0].id]);}else{setRevealed(Array.from(new Set([...revealed,...cardMyths.map(m=>m.id)])));}};
  const currentQuiz=mythQuizQuestions[quizIndex];
  const selectedOption=quizAnswers[currentQuiz.id];
  const quizScore=mythQuizQuestions.reduce((acc,q)=>acc+(quizAnswers[q.id]===q.answerIndex?1:0),0);
  const answeredCount=Object.keys(quizAnswers).length;
  return <div className="page-wrap module-page"><div className="academy-top"><div><Eyebrow>ReadyNow MythBuster</Eyebrow><h1>Don’t believe everything you hear. Know the facts.</h1><p>Reveal clear explanations backed by trustworthy safety sources.</p></div><AcademyNav active="mythbuster"/></div><section className="myth-of-day"><div className="myth-badge">MYTH</div><div><Eyebrow>Myth of the day</Eyebrow><h2>{mythLibrary[0].statement}</h2><p>{mythLibrary[0].fact}</p><small>Source: {mythLibrary[0].source} · {t('From lesson: {lesson}',{lesson:t(mythLibrary[0].lessonTitle)})}</small></div></section><div className="myth-toolbar"><div className="tab-scroll">{mythCategories.map(item=><button className={category===item?'active':''} onClick={()=>setCategory(item)} key={item}>{t(item)}</button>)}</div><button className="button secondary" onClick={toggleAll}><Eye/>{t(allShownRevealed?'Hide all':'Reveal all')}</button></div><div className="myth-grid">{cardMyths.map(myth=>{const open=revealed.includes(myth.id);return <article className={`card flip-myth ${open?'revealed':''}`} key={myth.id}><Eyebrow>{t(myth.category)} · {open?t('Fact revealed'):t('Is this true?')}</Eyebrow><h2>{myth.statement}</h2>{open?<><p><strong>Fact:</strong> {myth.fact}</p><small>{myth.source} · {t('From lesson: {lesson}',{lesson:t(myth.lessonTitle)})}</small></>:<button className="button secondary" onClick={()=>setRevealed([...revealed,myth.id])}><Eye/>{t('Reveal Fact')}</button>}</article>})}</div><section className="quiz-card card"><div className="quiz-header"><div><Eyebrow>{t('Quick knowledge check')} · {t(currentQuiz.category)}</Eyebrow><strong>{t('Question {current} of {total}',{current:quizIndex+1,total:mythQuizQuestions.length})}</strong></div><span className="quiz-score-pill">{t('Score')}: {quizScore}/{answeredCount}</span></div><h2>{currentQuiz.question}</h2>{currentQuiz.options.map((option,idx)=><button className={selectedOption===idx?(idx===currentQuiz.answerIndex?'selected correct-choice':'selected wrong-choice'):(selectedOption!==undefined&&idx===currentQuiz.answerIndex?'correct-choice':'')} onClick={()=>setQuizAnswers({...quizAnswers,[currentQuiz.id]:idx})} key={option}><span>{option}</span>{selectedOption===idx&&<CheckCircle2/>}</button>)}{selectedOption!==undefined&&<div className={selectedOption===currentQuiz.answerIndex?'quiz-feedback correct':'quiz-feedback'}><strong>{selectedOption===currentQuiz.answerIndex?t('That’s right.'):t('Not quite.')}</strong><p>{currentQuiz.explanation}</p><small>{t('From lesson: {lesson}',{lesson:t(currentQuiz.lessonTitle)})}</small></div>}<div className="quiz-nav"><button className="button secondary" disabled={quizIndex===0} onClick={()=>setQuizIndex(quizIndex-1)}><ArrowLeft/>{t('Previous')}</button>{answeredCount>0&&<button className="button secondary" onClick={()=>{setQuizAnswers({});setQuizIndex(0);}}>{t('Reset quiz')}</button>}<button className="button primary" disabled={quizIndex===mythQuizQuestions.length-1} onClick={()=>setQuizIndex(quizIndex+1)}>{t('Next question')}<ArrowRight/></button></div></section></div>;
}

export function Scenarios() {
  const [activeId,setActiveId]=useState<string|null>(null);
  const [questionIndex,setQuestionIndex]=useState(0);
  const [selected,setSelected]=useState<number|null>(null);
  const [submitted,setSubmitted]=useState(false);
  const [answers,setAnswers]=useState<number[]>([]);
  const [complete,setComplete]=useState(false);
  const {t}=useLanguage();
  const iconFor=(id:string)=>id==='earthquake'?Wind:id==='fire'?Flame:id==='flood'?Droplets:id==='power'?Zap:id==='pet-safety'?PawPrint:id==='communication-kit'?MessageCircle:HeartPulse;
  const start=(id:string)=>{setActiveId(id);setQuestionIndex(0);setSelected(null);setSubmitted(false);setAnswers([]);setComplete(false)};
  const active=scenarioLibrary.find(s=>s.id===activeId);
  if(active){
    const Icon=iconFor(active.id);
    const question=active.questions[questionIndex];
    const rotation=questionIndex%4;
    const displayed=[...question.options.slice(rotation),...question.options.slice(0,rotation)];
    const correctIndex=(question.answer-rotation+4)%4;
    const score=answers.reduce((total,answer,index)=>{const q=active.questions[index],r=index%4;return total+(answer===(q.answer-r+4)%4?1:0)},0);
    const goTo=(index:number)=>{setQuestionIndex(index);const answer=answers[index];setSelected(answer??null);setSubmitted(answer!==undefined)};
    const submit=()=>{if(selected===null)return;const next=[...answers];next[questionIndex]=selected;setAnswers(next);setSubmitted(true)};
    const advance=()=>{if(questionIndex===active.questions.length-1){setComplete(true)}else goTo(questionIndex+1)};
    if(complete){
      const missed=active.questions.filter((_,index)=>{const r=index%4;return answers[index]!==((active.questions[index].answer-r+4)%4)});
      return <div className="page-wrap scenario-play"><section className="card scenario-complete"><div className={`scenario-icon ${active.tone}`}><Icon/></div><Eyebrow>Simulation complete</Eyebrow><h1>{t('{name} journey complete',{name:t(active.name)})}</h1><div className="result-score"><strong>{score}/{active.questions.length}</strong><span>{t('appropriate responses')}</span></div><p>{score===active.questions.length?'You made thoughtful choices throughout. Keep practising so these actions stay familiar.':'You built useful knowledge. Review the recommendations below and try the journey again when ready.'}</p><div className="result-lessons"><h2>Key safety lessons</h2>{active.questions.slice(0,3).map(q=><span key={q.recommended}><CheckCircle2/>{q.recommended}</span>)}</div>{missed.length>0&&<div className="improvement-list"><h2>Areas to strengthen</h2>{missed.map(q=><div key={q.question}><Lightbulb/><span><strong>{q.question}</strong><small>{q.recommended}</small></span></div>)}</div>}<div className="result-actions"><button className="button secondary" onClick={()=>start(active.id)}>{t('Retry Scenario')}</button><button className="button primary" onClick={()=>setActiveId(null)}>{t('Return to Scenarios')}</button></div></section></div>;
    }
    return <div className="page-wrap scenario-play"><button className="back-link" onClick={()=>setActiveId(null)}><ArrowLeft/>{t('All scenarios')}</button><div className="scenario-journey-head"><div><span className={`scenario-icon ${active.tone}`}><Icon/></span><span><Eyebrow>{t('{name} simulation',{name:t(active.name)})}</Eyebrow><strong>{t('Question {current} of {total}',{current:questionIndex+1,total:active.questions.length})}</strong></span></div><div className="scenario-score"><small>Current score</small><strong>{score}/{answers.length||0}</strong></div></div><div className="scenario-progress"><i style={{width:`${((questionIndex+(submitted?1:0))/active.questions.length)*100}%`}}/></div><section className="scenario-question card"><div className="situation-card"><Eyebrow>The situation</Eyebrow><p>{question.situation}</p></div><Eyebrow>What would you do?</Eyebrow><h1>{question.question}</h1><div className="scenario-options">{displayed.map((option,index)=><button disabled={submitted} className={`${selected===index?'selected':''} ${submitted&&index===correctIndex?'recommended':''} ${submitted&&selected===index&&index!==correctIndex?'not-recommended':''}`} onClick={()=>setSelected(index)} key={option}><span>{String.fromCharCode(65+index)}</span><strong>{option}</strong>{selected===index&&<CheckCircle2/>}</button>)}</div>{!submitted?<button className="button primary submit-answer" disabled={selected===null} onClick={submit}>{t('Submit Answer')}</button>:<div className={`scenario-feedback ${selected===correctIndex?'correct':''}`}><CheckCircle2/><div><h2>{t(selected===correctIndex?'A thoughtful, appropriate action':'A safer action is recommended')}</h2><strong>{question.recommended}</strong><p>{question.explanation}</p><small><BookOpen/><span data-no-translate>{question.reference}</span></small></div></div>}<div className="scenario-navigation"><button className="button secondary" disabled={questionIndex===0} onClick={()=>goTo(questionIndex-1)}><ArrowLeft/>{t('Previous')}</button>{submitted&&<button className="button primary" onClick={advance}>{questionIndex===active.questions.length-1?t('View results'):t('Continue')}<ArrowRight/></button>}</div></section></div>;
  }
  return <div className="page-wrap module-page"><div className="academy-top"><div><Eyebrow>Guided practice</Eyebrow><h1>What would you do next?</h1><p>Explore realistic situations through calm, verified and non-frightening choices.</p></div><AcademyNav active="scenarios"/></div><div className="scenario-grid">{scenarioLibrary.map(item=>{const Icon=iconFor(item.id);return <button className="card scenario-card" onClick={()=>start(item.id)} key={item.id}><span className={`scenario-icon ${item.tone}`}><Icon/></span><Eyebrow>{t('{count}-question journey',{count:item.questions.length})}</Eyebrow><h2>{t(item.name)}</h2><p>{item.intro}</p><span className="start-scenario">{t('Start scenario')} <ArrowRight/></span></button>})}</div></div>;
}

const resourceData=[
  ['Pet disaster preparedness','Pet Safety','Preparing evacuation kits, carriers and shelter plans for pets.','Red Cross','https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/pet-safety.html'],
  ['First aid tips for pet owners','Pet Safety','Veterinary first-aid basics before reaching an animal clinic.','AVMA','https://www.avma.org/resources-tools/pet-owners/emergencycare/first-aid-tips-pet-owners'],
  ['Disaster preparedness for pets','Pet Safety','Practical pet evacuation, microchip and care checklists.','ASPCA','https://www.aspca.org/pet-care/general-pet-care/disaster-preparedness'],
  ['Family emergency plan','Planning','Build a practical household communication and meeting plan.','Red Cross','https://www.redcross.org/get-help/how-to-prepare-for-emergencies/make-a-plan.html'],
  ['Emergency preparedness and response','General','Public-health guidance for emergencies and disasters.','WHO','https://www.who.int/emergencies'],
  ['Flood safety guide','Flood','Official Indian preparedness guidance before and during floods.','India NDMA','https://ndma.gov.in/'],
  ['How to make an emergency kit','Essentials','A practical visual overview for organizing basic supplies.','wikiHow','https://www.wikihow.com/Make-a-Disaster-Plan-for-Your-Family'],
  ['First aid reference','First Aid','Learn core first aid principles from a trusted humanitarian organization.','Red Cross','https://www.redcross.org/take-a-class/first-aid'],
  ['Earthquake preparedness','Earthquake','Official information for preparing homes and households.','India NDMA','https://ndma.gov.in/'],
];
export function Resources() {
  const [search,setSearch]=useState(''); const [source,setSource]=useState('All');
  const filtered=resourceData.filter(x=>(x[0]+x[1]+x[2]+x[3]).toLowerCase().includes(search.toLowerCase())&&(source==='All'||x[3]===source));
  return <div className="page-wrap module-page"><div className="academy-top"><div><Eyebrow>Verified resource library</Eyebrow><h1>Explore More</h1><p>Short ReadyNow summaries with direct links to original trusted sources.</p></div><AcademyNav active="resources"/></div><div className="resource-tools"><div className="search-box"><Search/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search resources…"/></div><div className="tab-scroll">{['All','WHO','Red Cross','India NDMA','AVMA','ASPCA','wikiHow'].map(item=><button className={source===item?'active':''} onClick={()=>setSource(item)} key={item}>{item}</button>)}</div></div><div className="resource-grid">{filtered.map(([title,category,description,name,url])=><article className="card resource-card" key={title}><div className="resource-source"><span>{name}</span><ExternalLink/></div><Eyebrow>{category}</Eyebrow><h2>{title}</h2><p>{description}</p><a className="button secondary" href={url} target="_blank" rel="noreferrer">Read original article <ExternalLink/></a></article>)}</div>{!filtered.length&&<div className="empty-state"><Search/><h2>No resources found</h2><p>Try a broader search or a different source.</p></div>}</div>;
}

export function Settings() {
  const {language,t}=useLanguage();
  const [profile,setProfile]=usePersistedState('readynow-household',{name:'The Patel Household',members:4,location:'Pune, Maharashtra',type:'Multigenerational home',mode:'standard',displayName:'Meera Patel',email:'meera@example.com',language:'English',notifications:true,learningReminders:false,largeText:false,reducedMotion:false});
  const [saved,setSaved]=useState(false);
  const [speaking,setSpeaking]=useState(false);
  const update=(key:string,value:unknown)=>{
    setProfile({...profile,[key]:value});
    if(key==='displayName'&&typeof value==='string'&&value.trim()){
      const clean=value.trim();
      try{
        const savedMembers=JSON.parse(localStorage.getItem('readynow-members')||'null');
        const list:Member[]=Array.isArray(savedMembers)?savedMembers:initialMembers;
        if(list.some(m=>m.id==='meera')){
          const updated=list.map(m=>{
            if(m.id!=='meera')return m;
            const oldFirst=m.name.split(/\s+/)[0];
            const nextFirst=clean.split(/\s+/)[0]||clean;
            return {...m,name:clean,initials:initialsFor(clean),preferred:m.preferred===oldFirst?nextFirst:m.preferred};
          });
          localStorage.setItem('readynow-members',JSON.stringify(updated));
          dispatchEvent(new CustomEvent('readynow:storage',{detail:'readynow-members'}));
        }
      }catch{}
    }
  };
  const setMode=(mode:'standard'|'elderly')=>setProfile({...profile,mode,largeText:mode==='elderly'});
  const toggleLargeText=(value:boolean)=>setProfile({...profile,largeText:value,...(!value&&profile.mode==='elderly'?{mode:'standard'}:{})});
  const toggleVoice=()=>{
    if(!('speechSynthesis' in window))return;
    if(speaking){window.speechSynthesis.cancel();setSpeaking(false);return}
    const utterance=new SpeechSynthesisUtterance(`${t('Profile and preferences')}. ${t('Choose a comfortable presentation')}.`);
    utterance.onend=()=>setSpeaking(false);
    utterance.onerror=()=>setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };
  const exportData=async()=>{
    const defaultInventory:PdfInventoryItem[]=[...inventorySeed.map(({icon:_,...item})=>({...item,expiry:'',notes:'',status:'Auto'})),...petInventorySeed];
    const members=safeReadLocalStorageJson('readynow-members',initialMembers);
    const pets=safeReadLocalStorageJson('readynow-pets',initialPets);
    const contacts=safeReadLocalStorageJson('readynow-contacts',defaultContacts);
    const householdChecklists=formatChecklistSections(hazardData,safeReadLocalStorageJson('readynow-checklist',initialChecklist));
    const petChecklists=formatChecklistSections(petHazardData,safeReadLocalStorageJson('readynow-pet-checklist',initialPetChecklist));
    const inventory=safeReadLocalStorageJson('readynow-inventory',defaultInventory);
    const notes=await loadPocketNotes().catch(()=>[]);
    await downloadHouseholdDataPdf({language,household:profile,members,pets,contacts,householdChecklists,petChecklists,inventory,notes});
  };
  const clearData=()=>{if(confirm('Delete all ReadyNow data saved in this browser?')){Object.keys(localStorage).filter(k=>k.startsWith('readynow')).forEach(k=>localStorage.removeItem(k));location.assign('/')}};
  return <div className="page-wrap settings-page"><PageHead eyebrow="Profile and preferences" title="Settings" text="Manage how ReadyNow works for your household." action={<button className="button primary" onClick={()=>{setSaved(true);setTimeout(()=>setSaved(false),2000)}}>{saved?<Check/>:<SettingsIcon/>}{t(saved?'Saved':'Save settings')}</button>}/><div className="settings-layout"><nav>{[['personal','Personal information',CircleUserRound],['household','Household settings',Home],['access','Accessibility',Accessibility],['language','Language',Languages],['notifications','Notifications',Bell],['privacy','Privacy and data',Lock]].map(([id,label,Icon])=>{const I=Icon as typeof Home;return <a href={`#${id}`} key={id as string}><I/>{t(label as string)}</a>})}</nav><div className="settings-sections"><section className="card" id="personal"><Eyebrow>Personal information</Eyebrow><h2>Your profile</h2><div className="form-grid"><label>Display name<input value={profile.displayName??'Meera Patel'} onChange={e=>update('displayName',e.target.value)}/></label><label>Email<input type="email" value={profile.email??'meera@example.com'} onChange={e=>update('email',e.target.value)}/></label></div></section><section className="card" id="household"><Eyebrow>Household settings</Eyebrow><h2>Shared plan</h2><label>Household name<input value={profile.name} onChange={e=>update('name',e.target.value)}/></label><label>General location<input value={profile.location} onChange={e=>update('location',e.target.value)}/></label></section><section className="card" id="access"><Eyebrow>Accessibility and experience</Eyebrow><h2>Choose a comfortable presentation</h2><div className="mode-switch">{[['standard',Sparkles,'Standard Mode','Full navigation and visual progress.'],['elderly',Accessibility,'Elderly Mode','Larger actions, simpler choices and priority contacts.']].map(([mode,Icon,title,text])=>{const I=Icon as typeof Sparkles;return <button className={profile.mode===mode?'selected':''} onClick={()=>setMode(mode as 'standard'|'elderly')} key={mode as string}><I/><span><strong>{t(title as string)}</strong><small>{t(text as string)}</small></span><CheckCircle2/></button>})}</div><Toggle label="Use larger text" value={profile.mode==='elderly'||Boolean(profile.largeText)} onChange={toggleLargeText}/><Toggle label="Reduce decorative motion" value={Boolean(profile.reducedMotion)} onChange={v=>update('reducedMotion',v)}/><button className="voice-control" onClick={toggleVoice}><Volume2/><span><strong>Voice assistance preview</strong><small>Hear important page content read aloud.</small></span>{t(speaking?'Stop':'Play')}</button></section><section className="card" id="language"><Eyebrow>Language</Eyebrow><h2>Language preferences</h2><p className="setting-description">Choose a language for navigation and common actions. Verified content still awaiting translation is clearly identified in English.</p><LanguageSelector/></section><section className="card" id="notifications"><Eyebrow>Notifications</Eyebrow><h2>Helpful reminders</h2><Toggle label="Supply and checklist reminders" value={profile.notifications!==false} onChange={v=>update('notifications',v)}/><Toggle label="Learning reminders" value={Boolean(profile.learningReminders)} onChange={v=>update('learningReminders',v)}/></section><section className="card danger-zone" id="privacy"><Eyebrow>Privacy and data</Eyebrow><h2>Your information stays yours</h2><p>Phase 1 data is stored locally in this browser. Export a copy or remove it completely.</p><div><Link className="button secondary" to="/offline-kit"><CloudOff/>{t('Offline Kit')}</Link><Link className="button secondary" to="/sync-settings"><Download/>{t('Local data and sync')}</Link><button className="button secondary" onClick={exportData}><Download/>{t('Export my data')}</button><button className="delete-button" onClick={clearData}><Trash2/>{t('Delete all data')}</button></div></section></div></div></div>;
}
function Toggle({label,value,onChange}:{label:string;value:boolean;onChange:(value:boolean)=>void}) {
  const {t}=useLanguage();
  return <div className="setting-toggle"><span>{t(label)}</span><button type="button" className={`toggle ${value?'on':''}`} onClick={()=>onChange(!value)} aria-pressed={value}><i/></button></div>;
}
