import { ChangeEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  AlertTriangle, ArrowLeft, ArrowRight, Backpack, Bell, BookOpen, Check, CheckCircle2,
  ChevronRight, CloudOff, Droplets, Edit3, ExternalLink, Flame, HeartPulse, Info, Lock,
  PawPrint, Phone, Play, Plus, Printer, ShieldCheck, Sparkles, Stethoscope, Tag, Trash2,
  Upload, Utensils, Wind, X, Zap,
} from 'lucide-react';
import { usePersistedState } from '../lib/persistence';
import { PocketNote } from '../lib/pocket-db';
import { useLanguage } from './i18n';

export type Pet = {
  id: string;
  name: string;
  animalType: string;
  breed: string;
  age: string;
  photo?: string;
  description: string;
  distinguishingFeatures: string;
  allergies: string;
  medicalConditions: string;
  medications: string;
  vaccinations: string;
  vetName: string;
  vetPhone: string;
  microchipId: string;
  ownerContact: string;
};

export const initialPets: Pet[] = [
  {
    id: 'milo',
    name: 'Milo',
    animalType: 'Dog',
    breed: 'Golden Retriever',
    age: '4 years',
    description: 'Medium-large golden coat, warm amber eyes, wears a green collar with reflective tag.',
    distinguishingFeatures: 'Small white patch on chest and slightly notched left ear tip.',
    allergies: 'Sensitive to chicken-based treats; avoid table scraps.',
    medicalConditions: 'Mild seasonal skin allergy during monsoon.',
    medications: 'Antihistamine chewable as advised by vet during flare-ups.',
    vaccinations: 'Rabies (Oct 2025), DHPPi + Lepto (Nov 2025) — current.',
    vetName: 'Dr. Kavita Kulkarni · Sahyadri Vet Clinic',
    vetPhone: '+91 98200 11223',
    microchipId: 'IND-900118000452198',
    ownerContact: 'Meera Patel · +91 98111 00000',
  },
];

export const petHazardData = [
  {
    id: 'pet-fire',
    label: 'Fire evacuation',
    icon: Flame,
    tone: 'terra',
    intro: 'Keep leashes and carriers near exits so pets can evacuate quickly without delay.',
    tasks: [
      'Place a pet alert sticker near the main entrance noting how many pets live inside',
      'Keep leashes, harnesses and rigid carriers beside the primary exit route',
      'Identify where each pet tends to hide when frightened by smoke alarms',
      'Practise guiding or crating pets calmly during family fire drills',
      'Never re-enter a burning home; inform firefighters immediately if a pet is missing',
    ],
  },
  {
    id: 'pet-flood',
    label: 'Flood evacuation',
    icon: Droplets,
    tone: 'sky',
    intro: 'Evacuate early with pets before water rises and keep animals out of floodwater.',
    tasks: [
      'Identify pet-friendly higher ground, relatives or boarding shelters before monsoon season',
      'Pack waterproof copies of vaccination records and veterinary contact details',
      'Move pet food, litter and crates above expected floor water levels',
      'Never leave pets chained, tethered or locked in crates during rising water',
      'Rinse paws and coat with clean water if a pet contacts floodwater, and watch for illness',
    ],
  },
  {
    id: 'pet-earthquake',
    label: 'Earthquakes',
    icon: Wind,
    tone: 'sage',
    intro: 'Secure heavy shelves near pet resting areas and prepare for frightened behaviour after shaking.',
    tasks: [
      'Keep pet beds and crates away from tall bookcases, glass windows and heavy appliances',
      'Drop, Cover and Hold On yourself first; do not chase panicked animals during shaking',
      'Check fences, gates and window screens for damage before letting pets outside afterwards',
      'Use a secure leash or carrier outside since aftershocks can startle pets into running',
      'Keep sturdy footwear and a towel handy for broken glass or paw protection',
    ],
  },
  {
    id: 'pet-weather',
    label: 'Extreme weather',
    icon: CloudOff,
    tone: 'yellow',
    intro: 'Protect animals from heatwaves, heavy storms, lightning and cold snaps indoors.',
    tasks: [
      'Bring all outdoor pets inside early before heat peaks, thunderstorms or hail',
      'Provide shaded, ventilated spaces with extra cool drinking water during heatwaves',
      'Create a quiet, windowless interior safe room for pets anxious about thunder or sirens',
      'Check paws before walks on hot pavement and avoid strenuous exercise at midday',
      'Store backup towels, dry bedding and extra pet food for multi-day weather disruptions',
    ],
  },
  {
    id: 'pet-power',
    label: 'Power outages',
    icon: Zap,
    tone: 'rose',
    intro: 'Maintain safe temperatures, refrigerated pet medicines and battery lighting.',
    tasks: [
      'Keep insulated cooling packs ready if any pet insulin or medicine needs refrigeration',
      'Use battery lanterns instead of unattended candles that tails or paws could knock over',
      'Know how to operate cooling fans or battery aerators for sensitive birds or small pets',
      'Keep pets away from fallen power lines and outdoor generators',
      'Verify manual latches on electronic pet doors or feeders work during an outage',
    ],
  },
  {
    id: 'pet-missing',
    label: 'Missing pets',
    icon: PawPrint,
    tone: 'cream',
    intro: 'Act fast with clear photos, microchip IDs and coordinated neighbourhood searches.',
    tasks: [
      'Keep recent clear front and side photos plus microchip numbers updated in ReadyNow',
      'Confirm collar ID tags have a current family phone number and microchip registry is active',
      'Search nearby hiding spots calmly with familiar food or scent items before widening search',
      'Contact local veterinary clinics, animal welfare groups and municipal shelters immediately',
      'Print the Missing Pet identification sheet from ReadyNow for responders and neighbours',
    ],
  },
] as const;

export const initialPetChecklist = Object.fromEntries(
  petHazardData.map((h, i) => [h.id, h.tasks.map((_, t) => t < (i === 5 ? 2 : 1))])
) as Record<string, boolean[]>;

export const petInventorySeed = [
  { id: 101, name: 'Pet food', category: 'Pet Supplies', quantity: 5, recommended: 7, unit: 'days', expiry: '', notes: 'Store in an airtight waterproof container', status: 'Auto', isPet: true },
  { id: 102, name: 'Pet drinking water', category: 'Pet Supplies', quantity: 6, recommended: 10, unit: 'litres', expiry: '', notes: 'Separate clean supply for pets', status: 'Auto', isPet: true },
  { id: 103, name: 'Pet medicines', category: 'Pet Supplies', quantity: 1, recommended: 2, unit: 'packs', expiry: '', notes: 'Include prescription copies & dosage instructions', status: 'Auto', isPet: true },
  { id: 104, name: 'Leashes and harnesses', category: 'Pet Supplies', quantity: 1, recommended: 1, unit: 'set', expiry: '', notes: 'Keep near the main door for fast evacuation', status: 'Auto', isPet: true },
  { id: 105, name: 'Pet carriers', category: 'Pet Supplies', quantity: 1, recommended: 1, unit: 'carrier', expiry: '', notes: 'Label with pet name and owner phone number', status: 'Auto', isPet: true },
  { id: 106, name: 'Litter and hygiene supplies', category: 'Pet Supplies', quantity: 1, recommended: 2, unit: 'packs', expiry: '', notes: 'Waste bags, litter tray liners and pet-safe wipes', status: 'Auto', isPet: true },
  { id: 107, name: 'Pet first-aid supplies', category: 'Pet Supplies', quantity: 0, recommended: 1, unit: 'kit', expiry: '', notes: 'Gauze, non-stick pads, saline, tick tweezers & vet number', status: 'Auto', isPet: true },
];

export const petLessons = [
  {
    id: 'pet-first-aid',
    title: 'Basic pet first aid',
    category: 'Pet Safety',
    description: 'Stabilise minor injuries safely, prevent bites from pain, and recognise when urgent vet care is required.',
    icon: Stethoscope,
    tone: 'terra',
    time: '9 min',
    steps: [
      'Approach slowly and speak calmly; injured or frightened pets may bite or scratch instinctively.',
      'Check breathing and control visible bleeding using clean gauze with gentle, steady pressure.',
      'Do not give human painkillers or medicines—many common human drugs are toxic to pets.',
      'Call your veterinarian or emergency animal clinic promptly and transport the pet safely in a carrier or blanket sling.',
    ],
    warning: 'General first aid only supports safe transport—always seek licensed veterinary care for trauma, poisoning, heatstroke or breathing distress.',
    source: 'AVMA Pet First Aid guidance',
    sourceUrl: 'https://www.avma.org/resources-tools/pet-owners/emergencycare/first-aid-tips-pet-owners',
    videoLabel: 'Red Cross Pet First Aid resource',
    videoUrl: 'https://www.redcross.org/take-a-class/first-aid/cat-dog-first-aid',
  },
  {
    id: 'pet-evacuation',
    title: 'Emergency evacuation with pets',
    category: 'Pet Safety',
    description: 'Move pets quickly and safely with pre-packed carriers, leashes and vaccination documents.',
    icon: PawPrint,
    tone: 'sage',
    time: '8 min',
    steps: [
      'Keep leashes, harnesses and labelled carriers in an accessible spot near your primary exit.',
      'Bring at least three days of pet food, clean water, medicines and vaccination records.',
      'Never leave pets behind or tethered indoors if authorities advise evacuation.',
      'Confirm pet-friendly shelters or boarding contacts ahead of time because many human shelters only allow service animals.',
    ],
    warning: 'Never delay human evacuation unnecessarily, and never re-enter an unsafe building once outside.',
    source: 'Red Cross Pet Disaster Preparedness',
    sourceUrl: 'https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/pet-safety.html',
    videoLabel: 'ASPCA Disaster Preparedness for Pets',
    videoUrl: 'https://www.aspca.org/pet-care/general-pet-care/disaster-preparedness',
  },
  {
    id: 'pet-identification',
    title: 'Pet identification and records',
    category: 'Pet Safety',
    description: 'Combine collar tags, microchips and current photos so lost pets reunite faster.',
    icon: Tag,
    tone: 'sky',
    time: '6 min',
    steps: [
      'Keep an engraved collar tag with two working phone numbers on your pet at all times.',
      'Ask your veterinarian about microchipping and verify your contact details in the registry annually.',
      'Save clear photos showing face, full body and any unique markings in ReadyNow.',
      'Keep vaccination certificates and medical alert notes offline so temporary shelters can accept your pet.',
    ],
    warning: 'Collars can slip off during emergencies—redundant microchip and photo records significantly improve reunion rates.',
    source: 'AVMA Microchipping & Pet ID guidance',
    sourceUrl: 'https://www.avma.org/resources-tools/pet-owners/petcare/microchipping-animals-faq',
    videoLabel: 'AVMA Pet Identification guide',
    videoUrl: 'https://www.avma.org/resources-tools/pet-owners/emergencycare/pets-and-disasters',
  },
  {
    id: 'pet-distress',
    title: 'Recognising distress in pets',
    category: 'Pet Safety',
    description: 'Spot early signs of heatstroke, smoke inhalation, dehydration and panic before crises escalate.',
    icon: HeartPulse,
    tone: 'rose',
    time: '7 min',
    steps: [
      'Watch for heavy continuous panting, bright red or pale gums, drooling, staggering or collapse—key signs of heatstroke.',
      'Notice hidden withdrawal, trembling, dilated pupils, flattened ears or sudden aggression from fear.',
      'Check breathing effort after smoke or dust exposure; coughing or open-mouth breathing in cats is urgent.',
      'Move the animal to a cool, quiet area, offer small sips of water if alert, and contact a veterinarian immediately.',
    ],
    warning: 'Never immerse an overheated pet in ice-cold water; use cool (not icy) damp towels and immediate veterinary support.',
    source: 'ASPCA & RSPCA Animal Welfare guidance',
    sourceUrl: 'https://www.rspca.org.uk/adviceandwelfare/seasonal/summer/dogs',
    videoLabel: 'RSPCA Heat & Distress signs',
    videoUrl: 'https://www.rspca.org.uk/adviceandwelfare/pets',
  },
  {
    id: 'pet-calm',
    title: 'Keeping pets calm in emergencies',
    category: 'Pet Safety',
    description: 'Reduce sensory overload during storms, sirens, power cuts and unfamiliar shelters.',
    icon: Sparkles,
    tone: 'yellow',
    time: '7 min',
    steps: [
      'Maintain a steady, calm voice—pets pick up quickly on human panic.',
      'Offer a familiar unwashed shirt, blanket or favourite toy inside a covered carrier or quiet interior room.',
      'Close curtains and play soft steady sound to buffer thunder, sirens or outside commotion.',
      'Practise short positive crate and harness sessions before emergencies so carriers feel safe rather than scary.',
    ],
    warning: 'Do not sedate a pet using leftover medications without direct instructions from your veterinarian.',
    source: 'ASPCA Pet Stress & Noise guidance',
    sourceUrl: 'https://www.aspca.org/pet-care',
    videoLabel: 'ASPCA Calming & Behaviour guidance',
    videoUrl: 'https://www.aspca.org/pet-care',
  },
  {
    id: 'pet-shelter',
    title: 'Temporary shelter preparation',
    category: 'Pet Safety',
    description: 'Set up a clean, secure temporary space with sanitation, feeding routines and escape prevention.',
    icon: ShieldCheck,
    tone: 'cream',
    time: '8 min',
    steps: [
      'Choose a secure, well-ventilated indoor space away from doors that strangers open frequently.',
      'Keep food, fresh water bowls and litter trays separated cleanly and maintain regular feeding times.',
      'Post a visible card on the carrier or room door listing pet name, allergies, medicines and owner phone.',
      'Double-check collars or harnesses before opening doors in unfamiliar surroundings.',
    ],
    warning: 'Keep household disinfectants, batteries and human snacks well out of reach in temporary quarters.',
    source: 'Red Cross & NDMA Animal Care guidance',
    sourceUrl: 'https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/pet-safety.html',
    videoLabel: 'Red Cross Pet Safety Reference',
    videoUrl: 'https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/pet-safety.html',
  },
] as const;

export const petQuickGuides: PocketNote[] = [
  {
    id: 'guide-pet-evacuation',
    title: 'Pet emergency evacuation',
    category: 'Pet Safety',
    kind: 'quick',
    pinned: false,
    downloaded: true,
    updatedAt: 'Reviewed June 2025',
    content: 'Keep leashes, harnesses and labelled carriers near your main exit. Pack at least three days of pet food, clean drinking water, prescribed medicines, waste supplies and vaccination records. Never leave pets behind or tethered during floods or fires.',
    warning: 'Do not re-enter an unsafe building; inform emergency responders immediately if a pet is still inside.',
    source: 'Red Cross & AVMA pet preparedness guidance',
  },
  {
    id: 'guide-pet-first-aid',
    title: 'Pet first-aid essentials',
    category: 'Pet Safety',
    kind: 'quick',
    pinned: false,
    downloaded: true,
    updatedAt: 'Reviewed June 2025',
    content: 'Approach an injured animal slowly to prevent fear-induced bites. Apply gentle steady pressure with clean gauze for bleeding, cool overheated pets with room-temperature damp towels (never ice water), and transport in a secure carrier or blanket sling to a veterinarian.',
    warning: 'Never give human pain relievers to pets. General first aid is not a substitute for licensed veterinary care.',
    source: 'AVMA & Indian veterinary welfare guidance',
  },
];

export function PetPortrait({ pet, large = false }: { pet: Pet; large?: boolean }) {
  return (
    <div className={`portrait pet-portrait ${large ? 'portrait-large' : ''}`}>
      {pet.photo ? <img src={pet.photo} alt={pet.name} /> : <PawPrint />}
    </div>
  );
}

const ANIMAL_TYPES = ['Dog', 'Cat', 'Bird', 'Rabbit', 'Small Mammal', 'Other'] as const;

export function HouseholdPetsSection() {
  const { t } = useLanguage();
  const [pets, setPets] = usePersistedState<Pet[]>('readynow-pets', initialPets);
  const [adding, setAdding] = useState(false);
  const [photo, setPhoto] = useState<string | undefined>(undefined);

  const handlePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result));
    reader.readAsDataURL(file);
  };

  const addPet = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const created: Pet = {
      id: `pet-${Date.now()}`,
      name: String(f.get('name')).trim(),
      animalType: String(f.get('animalType') || 'Dog'),
      breed: String(f.get('breed') || '').trim() || 'Mixed / Unknown',
      age: String(f.get('age') || '').trim() || 'Age not added',
      photo,
      description: String(f.get('description') || '').trim() || 'Not added',
      distinguishingFeatures: String(f.get('distinguishingFeatures') || '').trim() || 'Not added',
      allergies: String(f.get('allergies') || '').trim() || 'No known allergies',
      medicalConditions: String(f.get('medicalConditions') || '').trim() || 'No known medical conditions',
      medications: String(f.get('medications') || '').trim() || 'No current medications',
      vaccinations: String(f.get('vaccinations') || '').trim() || 'Vaccination record not added',
      vetName: String(f.get('vetName') || '').trim() || 'Veterinarian not added',
      vetPhone: String(f.get('vetPhone') || '').trim(),
      microchipId: String(f.get('microchipId') || '').trim() || 'Not recorded',
      ownerContact: String(f.get('ownerContact') || '').trim() || 'Meera Patel · +91 98111 00000',
    };
    setPets([...pets, created]);
    setPhoto(undefined);
    setAdding(false);
  };

  return (
    <section className="pet-family-section" id="pets">
      <div className="section-heading pet-section-heading">
        <div>
          <span className="eyebrow"><PawPrint /> {t('Household Pets')}</span>
          <h2>{t('Four-legged family members')}</h2>
          <p>{t('Every member of the family deserves to be protected, including the four-legged ones.')}</p>
        </div>
        <div className="pet-section-actions">
          {pets.length > 0 && (
            <Link className="button secondary" to="/missing-pet">
              <AlertTriangle />{t('Missing Pet Mode')}
            </Link>
          )}
          <button className="button primary" onClick={() => { setPhoto(undefined); setAdding(true); }}>
            <Plus />{t('Add Pet')}
          </button>
        </div>
      </div>

      {pets.length > 0 ? (
        <div className="family-grid phase-family-grid">
          {pets.map((pet) => (
            <Link className="card person-card pet-card" to={`/family/pet/${pet.id}`} key={pet.id}>
              <PetPortrait pet={pet} />
              <h3 data-no-translate>{pet.name}</h3>
              <p>
                <span>{t(pet.animalType)}</span> · <span data-no-translate>{pet.breed}</span> · <span data-no-translate>{pet.age}</span>
              </p>
              <span className="contact-indicator">
                <Stethoscope />{pet.vetPhone ? t('Vet & medical info ready') : t('Tap to complete vet details')}
              </span>
              <small className="edit-link"><Edit3 />{t('View & edit pet')}</small>
            </Link>
          ))}
        </div>
      ) : (
        <div className="card pet-empty-card">
          <PawPrint />
          <div>
            <strong>{t('No pets registered yet')}</strong>
            <p>{t('Add your pets to keep photographs, veterinary contacts, vaccinations and emergency checklists ready.')}</p>
          </div>
          <button className="button secondary" onClick={() => { setPhoto(undefined); setAdding(true); }}>
            <Plus />{t('Add Pet')}
          </button>
        </div>
      )}

      {adding && (
        <div className="modal-backdrop">
          <form className="simple-modal inventory-editor" onSubmit={addPet}>
            <button type="button" className="close" onClick={() => setAdding(false)}><X /></button>
            <span className="eyebrow">{t('New pet profile')}</span>
            <h2>{t('Add a pet to your household')}</h2>
            <div className="pet-upload-row">
              <div className="portrait pet-portrait">{photo ? <img src={photo} alt="" /> : <PawPrint />}</div>
              <label className="button secondary pet-photo-btn">
                <Upload />{t('Upload pet photo')}
                <input type="file" accept="image/*" onChange={handlePhoto} hidden />
              </label>
            </div>
            <div className="field-row">
              <label>{t('Pet name')}<input name="name" required /></label>
              <label>{t('Animal type')}
                <select name="animalType" defaultValue="Dog">
                  {ANIMAL_TYPES.map((kind) => <option value={kind} key={kind}>{t(kind)}</option>)}
                </select>
              </label>
            </div>
            <div className="field-row">
              <label>{t('Breed')}<input name="breed" placeholder="e.g. Golden Retriever, Indie" /></label>
              <label>{t('Age')}<input name="age" placeholder="e.g. 3 years" /></label>
            </div>
            <label>{t('Physical description')}<input name="description" placeholder="Coat colour, size, collar colour…" /></label>
            <label>{t('Distinguishing features')}<input name="distinguishingFeatures" placeholder="Markings, scars, ear notch…" /></label>
            <div className="field-row">
              <label>{t('Allergies')}<input name="allergies" placeholder="Food or medicine allergies…" /></label>
              <label>{t('Medical conditions')}<input name="medicalConditions" placeholder="Chronic conditions or anxiety…" /></label>
            </div>
            <label>{t('Medication requirements')}<input name="medications" placeholder="Dose and schedule…" /></label>
            <label>{t('Vaccination information')}<input name="vaccinations" placeholder="Rabies, core shots and dates…" /></label>
            <div className="field-row">
              <label>{t('Veterinarian / Clinic')}<input name="vetName" placeholder="Dr. / Clinic name" /></label>
              <label>{t('Vet phone number')}<input name="vetPhone" placeholder="+91 98..." /></label>
            </div>
            <div className="field-row">
              <label>{t('Microchip or ID tag')}<input name="microchipId" placeholder="Microchip or tag number" /></label>
              <label>{t('Owner contact')}<input name="ownerContact" defaultValue="Meera Patel · +91 98111 00000" /></label>
            </div>
            <div className="editor-actions">
              <button type="button" className="button secondary" onClick={() => setAdding(false)}>{t('Cancel')}</button>
              <button type="submit" className="button primary"><Check />{t('Save Pet Profile')}</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

export function PetProfile() {
  const { t } = useLanguage();
  const { petId } = useParams();
  const navigate = useNavigate();
  const [pets, setPets] = usePersistedState<Pet[]>('readynow-pets', initialPets);
  const pet = pets.find((p) => p.id === petId) || pets[0];
  const [draft, setDraft] = useState<Pet | undefined>(pet);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (pet) {
      setDraft(pet);
      setEditing(false);
    }
  }, [pet?.id]);

  if (!pet || !draft) {
    return (
      <div className="page-wrap profile-page">
        <Link className="back-link" to="/family"><ArrowLeft />{t('Back to family')}</Link>
        <div className="card empty-state">
          <PawPrint />
          <h2>{t('Pet profile not found')}</h2>
          <Link className="button primary" to="/family">{t('Return to My Family')}</Link>
        </div>
      </div>
    );
  }

  const update = (key: keyof Pet, value: string) => setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
  const upload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => update('photo', String(reader.result));
    reader.readAsDataURL(file);
  };
  const save = () => {
    setPets(pets.map((p) => (p.id === pet.id ? draft : p)));
    setEditing(false);
  };
  const cancelEdit = () => {
    setDraft(pet);
    setEditing(false);
  };
  const remove = () => {
    if (confirm(`Delete ${pet.name}'s pet profile?`)) {
      setPets(pets.filter((p) => p.id !== pet.id));
      navigate('/family');
    }
  };

  return (
    <div className="page-wrap profile-page pet-profile-page">
      <Link className="back-link" to="/family"><ArrowLeft />{t('Back to family')}</Link>
      <div className="profile-header card">
        <div className="profile-photo-wrap">
          <PetPortrait pet={draft} large />
          {editing && (
            <label className="upload-photo">
              <Upload />{t('Upload photo')}
              <input type="file" accept="image/*" onChange={upload} />
            </label>
          )}
        </div>
        <div>
          <span className="eyebrow">{t('Private pet ID')}</span>
          {editing ? (
            <>
              <input className="title-input" value={draft.name} onChange={(e) => update('name', e.target.value)} />
              <div className="field-row" style={{ marginTop: 8 }}>
                <select value={draft.animalType} onChange={(e) => update('animalType', e.target.value)}>
                  {ANIMAL_TYPES.map((kind) => <option value={kind} key={kind}>{t(kind)}</option>)}
                </select>
                <input value={draft.breed} onChange={(e) => update('breed', e.target.value)} placeholder={t('Breed')} />
              </div>
            </>
          ) : (
            <>
              <h1 data-no-translate>{draft.name}</h1>
              <p><span>{t(draft.animalType)}</span> · <span data-no-translate>{draft.breed}</span> · <span data-no-translate>{draft.age}</span></p>
            </>
          )}
          <span className="privacy-pill"><Lock />{t('Stored only in this browser')}</span>
        </div>
        <div className="profile-actions">
          <button className="button secondary" onClick={() => (editing ? cancelEdit() : setEditing(true))}>
            <Edit3 />{t(editing ? 'Cancel' : 'Edit Profile')}
          </button>
          <button className="button primary" onClick={() => window.print()}>
            <Printer />{t('Print Pet ID card')}
          </button>
        </div>
      </div>

      <div className="profile-grid">
        <section className="card profile-details">
          <h2>{t('Identification & appearance')}</h2>
          <PetField label={t('Age')} value={draft.age} editing={editing} onChange={(v) => update('age', v)} />
          <PetField label={t('Physical description')} value={draft.description} editing={editing} onChange={(v) => update('description', v)} />
          <PetField label={t('Distinguishing features')} value={draft.distinguishingFeatures} editing={editing} onChange={(v) => update('distinguishingFeatures', v)} />
          <PetField label={t('Microchip or ID tag')} value={draft.microchipId} editing={editing} onChange={(v) => update('microchipId', v)} />
          <PetField label={t('Owner contact')} value={draft.ownerContact} editing={editing} onChange={(v) => update('ownerContact', v)} />
        </section>

        <section className="card profile-details">
          <h2>{t('Veterinary & medical care')}</h2>
          <PetField label={t('Allergies')} value={draft.allergies} editing={editing} onChange={(v) => update('allergies', v)} alert />
          <PetField label={t('Medical conditions')} value={draft.medicalConditions} editing={editing} onChange={(v) => update('medicalConditions', v)} alert />
          <PetField label={t('Medication requirements')} value={draft.medications} editing={editing} onChange={(v) => update('medications', v)} />
          <PetField label={t('Vaccination information')} value={draft.vaccinations} editing={editing} onChange={(v) => update('vaccinations', v)} />
          <PetField label={t('Veterinarian / Clinic')} value={draft.vetName} editing={editing} onChange={(v) => update('vetName', v)} />
          <PetField label={t('Vet phone number')} value={draft.vetPhone} editing={editing} onChange={(v) => update('vetPhone', v)} phone />
        </section>
      </div>

      <div className="vet-disclaimer">
        <Info />
        <small>{t('Veterinary records are stored for emergency preparedness only and do not replace professional veterinary advice.')}</small>
      </div>

      <div className="profile-footer-actions">
        {editing && (
          <button className="button primary" onClick={save}>
            <Check />{t('Save Information')}
          </button>
        )}
        <button className="delete-button" onClick={remove}>
          <Trash2 />{t('Delete Pet')}
        </button>
        <Link className="button secondary" to="/missing-pet">
          <AlertTriangle />{t('Open missing-pet view')}
        </Link>
      </div>

      <article className="print-id-card print-pet-card" aria-hidden="true">
        <header className="print-id-brand">
          <span><PawPrint /></span>
          <div><strong>ReadyNow</strong><small>Emergency Pet Identification</small></div>
          <i>PET ID</i>
        </header>
        <section className="print-id-person">
          <div className="print-id-photo">{draft.photo ? <img src={draft.photo} alt="" /> : <span><PawPrint /></span>}</div>
          <div>
            <small>HOUSEHOLD PET</small>
            <h1>{draft.name}</h1>
            <p><strong>{draft.animalType}</strong><i /> {draft.breed} <i /> {draft.age}</p>
            <span>Microchip / Tag: {draft.microchipId || 'Not recorded'}</span>
          </div>
        </section>
        <section className="print-id-details">
          <div className="print-id-field wide"><span>Physical description</span><strong>{draft.description || 'Not added'}</strong></div>
          <div className="print-id-field wide"><span>Distinguishing features</span><strong>{draft.distinguishingFeatures || 'Not added'}</strong></div>
          <div className="print-id-field alert"><span><AlertTriangle /> Allergies & medical alerts</span><strong>{[draft.allergies, draft.medicalConditions, draft.medications].filter(Boolean).join(' · ') || 'None recorded'}</strong></div>
          <div className="print-id-field"><span><Stethoscope /> Veterinarian & vaccines</span><strong>{[draft.vetName, draft.vetPhone, draft.vaccinations].filter(Boolean).join(' · ')}</strong></div>
          <div className="print-id-field contact"><span><Phone /> Owner emergency contact</span><strong>{draft.ownerContact || 'Not added'}</strong></div>
        </section>
        <footer className="print-id-footer">
          <div><Lock /><span><strong>Household Pet Identification Sheet</strong><small>Every member of the family deserves to be protected.</small></span></div>
          <p>ReadyNow · Pet Safety & Preparedness</p>
        </footer>
      </article>
    </div>
  );
}

function PetField({ label, value, editing, onChange, alert = false, phone = false }: {
  label: string; value: string; editing: boolean; onChange: (value: string) => void; alert?: boolean; phone?: boolean;
}) {
  return (
    <label className={`profile-field ${alert ? 'alert-field' : ''}`}>
      <span>{label}</span>
      {editing ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} />
      ) : phone && value ? (
        <a className="pet-phone-link" href={`tel:${value.replace(/\s+/g, '')}`} data-no-translate>{value}</a>
      ) : (
        <strong data-no-translate>{value || 'Not added'}</strong>
      )}
    </label>
  );
}

export function MissingPet() {
  const { t } = useLanguage();
  const [pets] = usePersistedState<Pet[]>('readynow-pets', initialPets);
  const [selectedId, setSelectedId] = useState(pets[0]?.id);
  const selected = pets.find((p) => p.id === selectedId) || pets[0];

  if (!selected) {
    return (
      <div className="page-wrap missing-page missing-pet-page">
        <div className="warning-head">
          <AlertTriangle />
          <div>
            <span className="eyebrow">{t('Missing Pet Mode')}</span>
            <h1>{t('Looking for a missing pet?')}</h1>
            <p>{t('Add a pet profile under My Family first to prepare printable missing-pet identification sheets.')}</p>
          </div>
        </div>
        <Link className="button primary" to="/family#pets"><PawPrint />{t('Go to My Family · Pets')}</Link>
      </div>
    );
  }

  const medicalAlert = [selected.allergies, selected.medicalConditions, selected.medications]
    .filter((x) => x && !x.toLowerCase().startsWith('no '))
    .join(' · ') || t('No critical medical alerts recorded');

  return (
    <div className="page-wrap missing-page missing-pet-page">
      <div className="missing-switcher">
        <Link className="back-link" to="/family#pets"><ArrowLeft />{t('Back to family')}</Link>
        <Link className="button secondary" to="/missing">{t('Switch to Missing Person view')}</Link>
      </div>
      <div className="warning-head">
        <AlertTriangle />
        <div>
          <span className="eyebrow">{t('Missing Pet Mode')}</span>
          <h1>{t('Looking for a missing pet?')}</h1>
          <p>{t('Select a pet to display or print an identification sheet for neighbours, shelters and veterinarians.')}</p>
        </div>
      </div>

      <div className="missing-layout">
        <aside className="missing-people">
          {pets.map((pet) => (
            <button className={selected.id === pet.id ? 'active' : ''} onClick={() => setSelectedId(pet.id)} key={pet.id}>
              <PetPortrait pet={pet} />
              <span>
                <strong data-no-translate>{pet.name}</strong>
                <small data-no-translate>{pet.breed}</small>
              </span>
              <ChevronRight />
            </button>
          ))}
        </aside>

        <section className="missing-detail card">
          <div className="missing-profile">
            <PetPortrait pet={selected} large />
            <div>
              <span className="eyebrow">{t('Selected pet')}</span>
              <h2 data-no-translate>{selected.name}</h2>
              <p><span>{t(selected.animalType)}</span> · <span data-no-translate>{selected.breed}</span> · <span data-no-translate>{selected.age}</span></p>
            </div>
          </div>

          <div className="missing-facts">
            <div><span>{t('Physical description')}</span><strong data-no-translate>{selected.description}</strong></div>
            <div><span>{t('Distinguishing features')}</span><strong data-no-translate>{selected.distinguishingFeatures}</strong></div>
            <div><span>{t('Owner contact')}</span><strong data-no-translate>{selected.ownerContact}</strong></div>
            <div><span>{t('Microchip or ID tag')}</span><strong data-no-translate>{selected.microchipId}</strong></div>
            <div className="missing-fact-alert"><span>{t('Relevant medical alerts')}</span><strong data-no-translate>{medicalAlert}</strong></div>
            <div><span>{t('Veterinarian / Clinic')}</span><strong data-no-translate>{selected.vetName}{selected.vetPhone ? ` · ${selected.vetPhone}` : ''}</strong></div>
          </div>

          <div className="privacy-warning">
            <Info />
            <p><strong>{t('Share carefully.')}</strong> {t('Print or share with neighbours, shelters and veterinary clinics to help bring your pet home safely.')}</p>
          </div>

          <div className="profile-actions">
            <button className="button primary" onClick={() => window.print()}>
              <Printer />{t('Print missing-pet sheet')}
            </button>
            <Link className="button secondary" to={`/family/pet/${selected.id}`}>
              <Edit3 />{t('Edit pet profile')}
            </Link>
          </div>
        </section>
      </div>

      <article className="print-id-card print-pet-card" aria-hidden="true">
        <header className="print-id-brand">
          <span><PawPrint /></span>
          <div><strong>MISSING PET</strong><small>ReadyNow Pet Identification</small></div>
          <i>URGENT</i>
        </header>
        <section className="print-id-person">
          <div className="print-id-photo">{selected.photo ? <img src={selected.photo} alt="" /> : <span><PawPrint /></span>}</div>
          <div>
            <small>{selected.animalType.toUpperCase()}</small>
            <h1>{selected.name}</h1>
            <p><strong>{selected.breed}</strong><i /> {selected.age}</p>
            <span>Microchip / Tag: {selected.microchipId}</span>
          </div>
        </section>
        <section className="print-id-details">
          <div className="print-id-field wide"><span>Physical description</span><strong>{selected.description}</strong></div>
          <div className="print-id-field wide"><span>Distinguishing features</span><strong>{selected.distinguishingFeatures}</strong></div>
          <div className="print-id-field alert"><span><AlertTriangle /> Medical alerts</span><strong>{medicalAlert}</strong></div>
          <div className="print-id-field"><span><Stethoscope /> Veterinarian</span><strong>{selected.vetName} {selected.vetPhone}</strong></div>
          <div className="print-id-field contact"><span><Phone /> Owner contact (if found)</span><strong>{selected.ownerContact}</strong></div>
        </section>
        <footer className="print-id-footer">
          <div><PawPrint /><span><strong>Please handle gently and contact owner or local vet</strong><small>Generated locally from ReadyNow Pet Safety.</small></span></div>
          <p>ReadyNow · Every member counts</p>
        </footer>
      </article>
    </div>
  );
}

export function DashboardPetCard() {
  const { t } = useLanguage();
  const [pets] = usePersistedState<Pet[]>('readynow-pets', initialPets);
  const [petChecklist] = usePersistedState('readynow-pet-checklist', initialPetChecklist);
  const [inventory, setInventory] = useState<Array<{ category?: string; quantity?: number; recommended?: number; status?: string }>>(() => {
    try {
      const saved = localStorage.getItem('readynow-inventory');
      return saved ? JSON.parse(saved) : petInventorySeed;
    } catch {
      return petInventorySeed;
    }
  });

  useEffect(() => {
    const syncInventory = () => {
      try {
        const saved = localStorage.getItem('readynow-inventory');
        setInventory(saved ? JSON.parse(saved) : petInventorySeed);
      } catch {
        setInventory(petInventorySeed);
      }
    };
    addEventListener('readynow:storage', syncInventory);
    addEventListener('storage', syncInventory);
    return () => {
      removeEventListener('readynow:storage', syncInventory);
      removeEventListener('storage', syncInventory);
    };
  }, []);

  if (!pets.length) return null;

  const petTasks = Object.values(petChecklist).flat();
  const pendingTasks = petTasks.filter((done) => !done).length;
  const rawPetItems = inventory.filter((item) => item.category === 'Pet Supplies');
  const petItems = rawPetItems.length ? rawPetItems : petInventorySeed;
  const readyItems = petItems.filter((item) => {
    if (item.status && item.status !== 'Auto') return item.status === 'Available';
    return (item.quantity ?? 0) >= (item.recommended ?? 1);
  }).length;
  const supplyRatio = `${readyItems}/${petItems.length}`;

  return (
    <section className="card pet-dashboard-card">
      <div className="pet-dashboard-head">
        <div>
          <span className="eyebrow"><PawPrint /> {t('Pet Safety & Preparedness')}</span>
          <h2>{t('Your household pets')}</h2>
          <p>{t('Every member of the family deserves to be protected, including the four-legged ones.')}</p>
        </div>
        <div className="pet-dashboard-links">
          <Link className="button secondary" to="/missing-pet"><AlertTriangle />{t('Missing Pet Mode')}</Link>
          <Link className="button primary" to="/checklist?tab=pets">{t('Pet checklists')} <ArrowRight /></Link>
        </div>
      </div>

      <div className="pet-dashboard-stats">
        <Link to="/family#pets" className="pet-stat-box">
          <PawPrint />
          <span><small>{t('Registered pets')}</small><strong>{pets.length}</strong></span>
        </Link>
        <Link to="/essentials?category=Pet+Supplies" className="pet-stat-box">
          <Backpack />
          <span><small>{t('Pet supplies ready')}</small><strong>{supplyRatio}</strong></span>
        </Link>
        <Link to="/checklist?tab=pets" className="pet-stat-box">
          <CheckCircle2 />
          <span><small>{t('Pending pet tasks')}</small><strong>{pendingTasks}</strong></span>
        </Link>
      </div>

      <div className="pet-quick-strip">
        {pets.map((pet) => (
          <Link to={`/family/pet/${pet.id}`} key={pet.id} className="pet-chip">
            <span className="pet-chip-avatar">{pet.photo ? <img src={pet.photo} alt="" /> : <PawPrint />}</span>
            <span>
              <strong data-no-translate>{pet.name}</strong>
              <small data-no-translate>{pet.breed}</small>
            </span>
            <ChevronRight />
          </Link>
        ))}
      </div>
    </section>
  );
}
