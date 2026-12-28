import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import {
  Accessibility, AlertTriangle, ArrowRight, BatteryCharging, BookOpen, Bot, Check, CheckCircle2,
  ChevronRight, CircleUserRound, CloudOff, Download, Droplets, Flame, HeartPulse, Home, House,
  Lightbulb, MapPin, Menu, MessageCircle, PackageCheck, PawPrint, Phone, Play, ShieldCheck,
  RefreshCw, Settings, ShoppingBag, Smartphone, Sparkles, Users, Wifi, Wind, X, Zap,
} from 'lucide-react';
import { saveOffline } from '../lib/storage';
import { LanguageSelector, TranslationNotice, useLanguage } from './i18n';

const nav = [
  ['/dashboard', 'Dashboard', Home],
  ['/checklist', 'Checklist', CheckCircle2],
  ['/essentials', 'Essentials', ShoppingBag],
  ['/learn', 'Learn', BookOpen],
  ['/family', 'Family', Users],
] as const;

function Brand() {
  return <Link className="brand" to="/" data-no-translate><span><ShieldCheck /></span>ReadyNow</Link>;
}

function readHouseholdPrefs() {
  try {
    const data = JSON.parse(localStorage.getItem('readynow-household') || '{}');
    const elderly = data.mode === 'elderly';
    return {
      elderly,
      largeText: elderly || Boolean(data.largeText),
      reducedMotion: Boolean(data.reducedMotion),
      displayName: typeof data.displayName === 'string' && data.displayName.trim() ? data.displayName.trim() : 'Meera Patel',
    };
  } catch {
    return { elderly: false, largeText: false, reducedMotion: false, displayName: 'Meera Patel' };
  }
}

export function Layout() {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [syncing, setSyncing] = useState(false);
  const [prefs, setPrefs] = useState(readHouseholdPrefs);
  const profileWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenu(false);
    setProfileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    const syncPrefs = () => setPrefs(readHouseholdPrefs());
    const syncStatus = (event: Event) => setSyncing((event as CustomEvent).detail === 'start');
    const handleOutside = (event: MouseEvent) => {
      if (profileWrapRef.current && !profileWrapRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    addEventListener('online', update);
    addEventListener('offline', update);
    addEventListener('readynow:storage', syncPrefs);
    addEventListener('readynow:sync', syncStatus);
    addEventListener('storage', syncPrefs);
    document.addEventListener('mousedown', handleOutside);
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
    return () => {
      removeEventListener('online', update);
      removeEventListener('offline', update);
      removeEventListener('readynow:storage', syncPrefs);
      removeEventListener('readynow:sync', syncStatus);
      removeEventListener('storage', syncPrefs);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, []);

  const initials = prefs.displayName.split(/\s+/).filter(Boolean).map((x: string) => x[0]).join('').slice(0, 2).toUpperCase() || 'MP';
  const visibleNav = prefs.elderly ? nav.filter(([to]) => ['/dashboard', '/family', '/essentials'].includes(to)) : nav;
  const mobileItems = prefs.elderly
    ? [...visibleNav, ['/readybot', 'ReadyBot', Bot] as const]
    : visibleNav;
  const showBotFab = !['/readybot', '/onboarding'].includes(pathname);

  return <div className={`app-shell ${prefs.elderly ? 'elderly-mode' : ''} ${prefs.largeText ? 'large-text' : ''} ${prefs.reducedMotion ? 'reduced-motion' : ''}`}>
    <header className="topbar">
      <Brand />
      <nav className={menu ? 'desktop-nav open' : 'desktop-nav'} aria-label="Main navigation">
        {visibleNav.map(([to, label]) => <NavLink key={to} to={to} onClick={() => setMenu(false)}>{t(label)}</NavLink>)}
        <div className="mobile-menu-language">
          <LanguageSelector />
        </div>
      </nav>
      <div className="header-actions">
        <LanguageSelector compact />
        <Link to="/offline-kit" className={`status ${syncing ? 'syncing' : online ? 'online' : 'offline'}`} title={t('Offline Kit')}>
          {syncing ? <RefreshCw className="spin" /> : online ? <Wifi /> : <CloudOff />}
          <span>{syncing ? t('Syncing locally') : t(online ? 'Online' : 'Offline ready')}</span>
        </Link>
        <div className="profile-menu-wrap" ref={profileWrapRef}>
          <button className="avatar" onClick={() => setProfileOpen(!profileOpen)} aria-label={t('Profile and settings')} aria-expanded={profileOpen}>
            <span data-no-translate>{initials}</span>
          </button>
          {profileOpen && (
            <div className="profile-menu">
              <div>
                <span className="avatar" data-no-translate>{initials}</span>
                <span>
                  <strong data-no-translate>{prefs.displayName}</strong>
                  <small>{t('Household administrator')}</small>
                </span>
              </div>
              <LanguageSelector />
              <div className="profile-menu-links">
                <Link to="/" onClick={() => setProfileOpen(false)}><Home />{t('Home')}</Link>
                <Link to="/offline-kit" onClick={() => setProfileOpen(false)}><CloudOff />{t('Offline Kit')}</Link>
                <Link to="/readybot" onClick={() => setProfileOpen(false)}><Bot />{t('ReadyBot')}</Link>
                <Link to="/settings" onClick={() => setProfileOpen(false)}><Settings />{t('Settings')}</Link>
              </div>
            </div>
          )}
        </div>
        <button className="menu-button" onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu}>{menu ? <X /> : <Menu />}</button>
      </div>
    </header>
    <TranslationNotice />
    <main><Outlet /></main>
    {showBotFab && (
      <Link className="bot-fab" to="/readybot" aria-label={t('Ask ReadyBot')}>
        <span className="bot-face"><Bot /></span>
        <span><strong>{t('Ask ReadyBot')}</strong></span>
      </Link>
    )}
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {mobileItems.map(([to, label, Icon]) => (
        <NavLink key={to} to={to}><Icon /><span>{t(label)}</span></NavLink>
      ))}
    </nav>
  </div>;
}

function Onboarding({ close }: { close: () => void }) {
  const [step, setStep] = useState(1);
  const [mode, setMode] = useState('standard');
  const navigate = useNavigate();
  return <div className="modal-backdrop">
    <section className="onboarding">
      <button className="close" onClick={close}><X /></button>
      <aside><div className="little-house"><House /></div><p>Step {step} of 3</p><div className="step-dots">{[1,2,3].map(n => <i className={n <= step ? 'active' : ''} key={n} />)}</div></aside>
      <div className="onboarding-content">
        {step === 1 && <><Eyebrow>Welcome home</Eyebrow><h2>Let’s prepare your household</h2><p>A few gentle questions help us create a plan that fits your real life.</p><label>Household name<input defaultValue="The Patel household" /></label><div className="field-row"><label>People<select defaultValue="4"><option>2</option><option>3</option><option>4</option><option>5+</option></select></label><label>Pets<select defaultValue="1"><option>0</option><option>1</option><option>2+</option></select></label></div></>}
        {step === 2 && <><Eyebrow>Your surroundings</Eyebrow><h2>What should we plan for?</h2><p>Choose local risks. You can change these anytime.</p><div className="choice-grid">{[[Flame,'Fire'],[Droplets,'Flood'],[Wind,'Severe weather'],[Zap,'Power outage']].map(([Icon,label]) => { const I = Icon as typeof Flame; return <button className="choice selected" key={label as string}><I/><span>{label as string}</span><Check/></button> })}</div><label>General location<div className="input-icon"><MapPin/><input defaultValue="Pune, Maharashtra" /></div></label></>}
        {step === 3 && <><Eyebrow>Make it comfortable</Eyebrow><h2>Choose your experience</h2><p>Both modes share the same household plan and can be switched anytime.</p>{[['standard',Sparkles,'Standard mode','Full visual experience and all tools'],['elderly',Accessibility,'Elderly mode','Larger type, voice support, simpler navigation']].map(([id,Icon,title,text]) => { const I = Icon as typeof Sparkles; return <button onClick={() => setMode(id as string)} className={`mode-card ${mode === id ? 'selected' : ''}`} key={id as string}><I/><span><strong>{title as string}</strong><small>{text as string}</small></span><CheckCircle2/></button> })}</>}
        <div className="modal-actions">{step > 1 && <button className="button secondary" onClick={() => setStep(step-1)}>Back</button>}<button className="button primary" onClick={() => step < 3 ? setStep(step+1) : navigate('/dashboard')}>{step < 3 ? 'Continue' : 'Build my plan'}<ArrowRight/></button></div>
      </div>
    </section>
  </div>;
}

function Eyebrow({ children }: { children: React.ReactNode }) { return <span className="eyebrow">{children}</span>; }
function PageTitle({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return <header className="page-title"><div><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{text}</p></div><div className="offline-badge"><CloudOff/><span><strong>Available offline</strong><small>Updated today</small></span></div></header>;
}

export function Landing() {
  const [show, setShow] = useState(false);
  return <><section className="hero">
    <div className="hero-copy"><Eyebrow><i className="pulse-dot" /> Preparedness, made human</Eyebrow><h1>Ready for the <em>unexpected.</em><br/>Together, always.</h1><p>Small, thoughtful steps today can make all the difference tomorrow. ReadyNow helps your family feel calm, capable and connected.</p><div className="hero-actions"><button className="button primary" onClick={() => setShow(true)}>Get prepared <ArrowRight/></button><Link className="button secondary" to="/dashboard"><Play fill="currentColor"/> Explore ReadyNow</Link></div><div className="trust-row"><span><ShieldCheck/>Verified guidance</span><span><CloudOff/>Works offline</span><span><HeartPulse/>Made for families</span></div></div>
    <div className="hero-scene"><img src="/assets/readynow-home.webp" alt="A family beside a cottage in a sunlit garden"/><div className="floating-card one"><ShieldCheck/><span><strong>Your family plan</strong><small>Safe & saved offline</small></span></div><div className="floating-card two"><CheckCircle2/><span><strong>78% ready</strong><small>Three steps this week</small></span></div></div>
  </section>
  <section className="landing-strip">{[['01','Know your risks','Personalized to where and how you live.'],['02','Prepare together','One calm step at a time.'],['03','Stay ready offline','Your essential plan stays with you.']].map(x => <div key={x[0]}><span>{x[0]}</span><strong>{x[1]}</strong><small>{x[2]}</small></div>)}</section>
  <section className="feature-intro"><Eyebrow>A caring companion</Eyebrow><h2>Everything your household needs,<br/>gathered in one safe place.</h2><div className="feature-cards"><Feature to="/checklist" icon={CheckCircle2} tone="sage" label="Personal plans" text="Small steps that build real confidence."/><Feature to="/learn" icon={BookOpen} tone="sky" label="ReadyNow Academy" text="Life-saving lessons, made simple."/><Feature to="/family" icon={Users} tone="yellow" label="Family safety" text="Keep the people you love connected."/></div></section>
  {show && <Onboarding close={() => setShow(false)}/>}</>;
}

function Feature({to, icon:Icon, tone, label, text}:{to:string;icon:typeof Home;tone:string;label:string;text:string}) {
  return <Link to={to} className={`feature-card ${tone}`}><Icon/><span>{label}</span><h3>{text}</h3><ArrowRight/></Link>;
}

const tasks = ['Store 12 litres of drinking water','Add Nani’s medication details','Practise your home fire exit','Download the flood safety guide'];
function TaskList({large=false}:{large?:boolean}) {
  const [done,setDone] = useState([true,false,false,true]);
  return <div className={large ? 'task-list large' : 'task-list'}>{tasks.map((task,i) => <button key={task} onClick={() => setDone(done.map((v,n) => n===i?!v:v))} className={`task ${done[i]?'checked':''}`}><span className="check-box">{done[i]&&<Check/>}</span><span><strong>{task}</strong><small>{i%2?'Family safety':'Recommended for your household'}</small></span><ChevronRight/></button>)}</div>;
}

export function Dashboard() {
  const [elderly,setElderly] = useState(false);
  return <div className={`page-wrap ${elderly?'elderly':''}`}>
    <section className="welcome-panel"><div><Eyebrow>Monday, 24 June</Eyebrow><h1>Good morning, Meera.</h1><p>Your household is making wonderful progress. One small task today keeps everyone safer.</p></div><div className="mode-toggle"><Accessibility/><span>Elderly mode</span><button className={`toggle ${elderly?'on':''}`} onClick={() => setElderly(!elderly)}><i/></button></div></section>
    <section className="dashboard-grid">
      <article className="card readiness-card"><div className="card-heading"><div><Eyebrow>Household readiness</Eyebrow><h2>You’re growing stronger</h2></div><span className="trend">+12% this month</span></div><div className="readiness-content"><div className="readiness-ring"><div><strong>78%</strong><span>Ready</span></div></div><div className="score-copy"><strong>Great progress</strong><p>Your essentials and contacts are in good shape. Focus next on practising your family meeting point.</p><Link to="/checklist">View full readiness plan <ArrowRight/></Link></div></div><div className="mini-stats"><span><ShieldCheck/>Plan <b>86%</b></span><span><PackageCheck/>Supplies <b>72%</b></span><span><Users/>Family <b>80%</b></span></div></article>
      <aside className="card next-step"><Eyebrow>Next best step</Eyebrow><div className="next-icon"><Flame/></div><h2>Practise your fire exit</h2><p>Walk through two safe ways out with everyone at home.</p><button className="button primary">Start 10-min activity <ArrowRight/></button></aside>
      <article className="card today-card"><div className="card-heading"><div><Eyebrow>Today’s plan</Eyebrow><h2>Four thoughtful steps</h2></div><span>2 of 4 done</span></div><TaskList/></article>
      <article className="card supplies-card"><div className="card-heading"><div><Eyebrow>Essentials</Eyebrow><h2>Supply snapshot</h2></div><Link to="/essentials">View all</Link></div>{[['Water','9 of 12 L',75,Droplets],['First-aid kit','Complete',100,HeartPulse],['Power banks','1 needs charging',42,BatteryCharging]].map(([n,t,v,Icon]) => { const I=Icon as typeof Droplets; return <div className="supply" key={n as string}><span className="supply-icon"><I/></span><span><strong>{n as string}</strong><small>{t as string}</small><i><b style={{width:`${v}%`}}/></i></span></div>})}</article>
      <article className="card offline-card"><div className="offline-illustration"><Smartphone/><span><CloudOff/></span></div><div><Eyebrow>Offline ready</Eyebrow><h2>Your safety plan travels with you</h2><p>14 guides, 5 family profiles and all emergency contacts are saved on this device.</p><button className="text-button"><Download/>Manage downloads</button></div></article>
    </section>
    <Link className="bot-fab" to="/readybot"><span className="bot-face"><Bot/></span><span><strong>Ask ReadyBot</strong><small>Guidance, even offline</small></span><MessageCircle/></Link>
  </div>;
}

const emergencies = [[Flame,'House fire','terra',7,9],[Droplets,'Flood','sky',4,8],[Zap,'Power outage','yellow',6,7],[Wind,'Severe weather','sage',3,7],[HeartPulse,'Medical emergency','rose',5,8]] as const;
export function Checklist() {
  const [active,setActive]=useState(0); const [Icon,name,tone,done,total]=emergencies[active];
  return <div className="page-wrap module-page"><PageTitle eyebrow="My preparedness plan" title="A little more ready, every day." text="Your plan adapts to your household, location and needs."/><div className="module-layout"><aside className="category-list">{emergencies.map(([I,n,t,d,all],i)=><button className={i===active?'active':''} onClick={()=>setActive(i)} key={n}><span className={`category-icon ${t}`}><I/></span><span><strong>{n}</strong><small>{d} of {all} complete</small></span><ChevronRight/></button>)}</aside><article className="card detail-panel"><div className="detail-hero"><span className={`category-icon ${tone}`}><Icon/></span><div><Eyebrow>Personal checklist</Eyebrow><h2>{name} readiness</h2><p>{done} of {total} actions completed</p></div><div className="compact-ring">{Math.round(done/total*100)}%</div></div><h3>Do these before an emergency</h3><TaskList large/><div className="info-note"><Lightbulb/><span><strong>Why this matters</strong><p>Practising once makes it much easier to act calmly when every minute matters.</p></span></div></article></div></div>;
}

const supplies = [['Drinking water','9 litres stored','Running low',Droplets,'sky'],['First-aid supplies','Checked 2 days ago','Available',HeartPulse,'terra'],['Flashlights','2 working','Available',Lightbulb,'yellow'],['Power banks','1 of 2 charged','Running low',BatteryCharging,'sage'],['Essential medicines','Refill in 4 days','Running low',PackageCheck,'rose'],['Emergency blankets','None recorded','Out of stock',Wind,'cream']] as const;
export function Essentials() {
  return <div className="page-wrap module-page"><PageTitle eyebrow="Household essentials" title="The supplies that keep you steady." text="Track what you have, spot what is running low and shop only when needed."/><div className="inventory-summary">{[['Readiness','72%'],['Available','8'],['Running low','3'],['Out of stock','1']].map(x=><div key={x[0]}><span>{x[0]}</span><strong>{x[1]}</strong></div>)}</div><div className="inventory-grid">{supplies.map(([name,note,status,Icon,tone])=><article className="card inventory-card" key={name}><div className={`product-icon ${tone}`}><Icon/></div><h3>{name}</h3><p>{note}</p><span className={`stock ${status.toLowerCase().replaceAll(' ','-')}`}>{status}</span><div className="inventory-actions"><button>Update</button><a href={`https://www.amazon.in/s?k=${encodeURIComponent(name)}`} target="_blank" rel="noreferrer"><ShoppingBag/>Shop</a></div></article>)}</div><div className="connection-note"><Wifi/><span><strong>Shopping opens an external partner</strong><small>Amazon, Blinkit and Zepto links require an internet connection.</small></span></div></div>;
}

export function Academy() {
  const [saved,setSaved]=useState<string[]>([]);
  const lessons=[['First aid essentials','12 min • Audio included',HeartPulse,'terra'],['Calm through a power cut','8 min • Interactive',Lightbulb,'yellow'],['Flood water safety','10 min • Illustrated',Droplets,'sky']] as const;
  const toggle=async(n:string)=>{const next=saved.includes(n)?saved.filter(x=>x!==n):[...saved,n];setSaved(next);await saveOffline('academy',next)};
  return <div className="page-wrap module-page"><PageTitle eyebrow="ReadyNow Academy" title="Learn now. Feel calmer later." text="Short, trusted lessons for the moments that matter."/><section className="featured-lesson"><div className="lesson-visual"><span><Play fill="currentColor"/></span></div><div><Eyebrow>Featured lesson</Eyebrow><h2>What to do in the first 60 seconds of a house fire</h2><p>A calm, illustrated walkthrough you can practise with your whole household.</p><div className="lesson-meta"><span>9 minutes</span><span>Beginner friendly</span><span>Red Cross guidance</span></div><button className="button primary"><Play fill="currentColor"/>Start lesson</button></div></section><div className="lesson-grid">{lessons.map(([n,m,I,t])=><article className="card lesson-card" key={n}><div className={`lesson-icon ${t}`}><I/></div><Eyebrow>Essential guide</Eyebrow><h3>{n}</h3><p>{m}</p><button onClick={()=>toggle(n)}>{saved.includes(n)?<CheckCircle2/>:<Download/>}{saved.includes(n)?'Saved offline':'Save offline'}</button></article>)}</div><section className="myth-card"><div className="myth-badge">MYTH</div><div><Eyebrow>Myth of the day</Eyebrow><h2>“You should open windows during a tornado.”</h2><p><strong>Fact:</strong> Go to a small interior room on the lowest level, away from windows.</p><small>Source: Ready.gov severe weather guidance</small></div><button className="button secondary">Test your knowledge <ArrowRight/></button></section></div>;
}

export function Family() {
  const people=[['Meera','Household lead','MP'],['Arjun','Partner','AP'],['Nani','Medication alert','NP'],['Aanya','Child','AA']];
  return <div className="page-wrap module-page"><PageTitle eyebrow="Family safety" title="The people at the heart of your plan." text="Profiles, contacts and care notes—private and saved for offline access."/><div className="family-layout"><section><div className="section-heading"><div><h2>Your household</h2><p>4 people and 1 pet</p></div><button className="button secondary">Add member</button></div><div className="family-grid">{people.map(([n,r,i],x)=><article className="card person-card" key={n}><div className={`portrait p${x}`}>{i}</div><h3>{n}</h3><p>{r}</p><span><ShieldCheck/>Saved offline</span></article>)}<article className="card person-card"><div className="portrait"><PawPrint/></div><h3>Milo</h3><p>Golden retriever</p><span><ShieldCheck/>Saved offline</span></article></div></section><aside><article className="card emergency-contact-card"><Eyebrow>Emergency contacts</Eyebrow><h2>Help is one tap away</h2><a href="tel:112"><Phone/><span><strong>National emergency</strong><small>112</small></span></a><a href="tel:+919800000000"><CircleUserRound/><span><strong>Priya Shah</strong><small>Family contact</small></span></a></article><button className="missing-button"><AlertTriangle/><span><strong>Someone is missing</strong><small>Open photos and identifying information</small></span><ChevronRight/></button></aside></div></div>;
}

export function ReadyBot() {
  const [messages,setMessages]=useState([{by:'bot',text:'Hello, Meera. I’m here to help your household prepare with clear, verified guidance—even when you are offline.'}]);
  const [input,setInput]=useState('');
  const send=(q=input)=>{if(!q.trim())return;setMessages([...messages,{by:'you',text:q},{by:'bot',text:'Keep your go-bag light and practical: water, shelf-stable food, medicines, a flashlight, power bank, copies of key documents and comfort items. Review it every six months.'}]);setInput('')};
  return <div className="bot-page"><aside className="bot-sidebar"><div className="bot-character"><Bot/></div><Eyebrow>Your preparedness companion</Eyebrow><h1>ReadyBot</h1><p>Trusted answers from your downloaded ReadyNow knowledge library.</p><div className="knowledge-status"><CloudOff/><span><strong>Offline knowledge ready</strong><small>326 verified passages • Updated today</small></span></div><div className="bot-safety"><ShieldCheck/><p><strong>Safety comes first.</strong> ReadyBot uses verified sources and tells you when to contact emergency services.</p></div></aside><section className="chat-panel"><header><div><strong>ReadyBot guidance</strong><span><i/>Available offline</span></div><button><Download/>Sources</button></header><div className="messages">{messages.map((m,i)=><div className={`message ${m.by}`} key={i}>{m.by==='bot'&&<span className="tiny-bot"><Bot/></span>}<div><p>{m.text}</p>{m.by==='bot'&&i>0&&<small><BookOpen/>Based on ReadyNow Go-Bag Guide and Red Cross guidance</small>}</div></div>)}{messages.length===1&&<div className="suggestions"><span>Try asking</span>{['What belongs in a go-bag?','How much water do we need?','Make a power-cut plan'].map(s=><button onClick={()=>send(s)} key={s}>{s}<ArrowRight/></button>)}</div>}</div><div className="chat-input"><input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()} placeholder="Ask a preparedness question…"/><button onClick={()=>send()}><ArrowRight/></button><small><ShieldCheck/>For immediate danger, call local emergency services.</small></div></section></div>;
}
