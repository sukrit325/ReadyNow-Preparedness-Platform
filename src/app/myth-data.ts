export type MythCategory = 'Earthquakes & Fire' | 'Floods & Outages' | 'First Aid & Kits' | 'Pet Safety';

export type MythItem = {
  id: string;
  category: MythCategory;
  statement: string;
  fact: string;
  source: string;
  lessonTitle: string;
};

export type MythQuizQuestion = {
  id: string;
  category: MythCategory;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  lessonTitle: string;
};

export const mythCategories = ['All', 'Pet Safety', 'Earthquakes & Fire', 'Floods & Outages', 'First Aid & Kits'] as const;

export const mythLibrary: MythItem[] = [
  {
    id: 'doorway-earthquake',
    category: 'Earthquakes & Fire',
    statement: '“Stand in a doorway during an earthquake.”',
    fact: 'Modern doorways are not safer than other parts of a building. Drop, Cover and Hold On under sturdy furniture.',
    source: 'USGS & India NDMA earthquake guidance',
    lessonTitle: 'Drop, Cover and Hold On',
  },
  {
    id: 'shallow-flood',
    category: 'Floods & Outages',
    statement: '“You can drive through shallow flood water.”',
    fact: 'Water depth is difficult to judge, roads may be damaged and moving water can carry a vehicle away. Turn around.',
    source: 'India NDMA flood guidance',
    lessonTitle: 'Move early during a flood',
  },
  {
    id: 'butter-burn',
    category: 'First Aid & Kits',
    statement: '“Butter helps a burn heal.”',
    fact: 'Butter traps heat. Cool a minor burn under clean, cool running water and seek medical guidance for serious burns.',
    source: 'Red Cross first aid guidance',
    lessonTitle: 'First aid: respond with confidence',
  },
  {
    id: 'pet-human-painkiller',
    category: 'Pet Safety',
    statement: '“A small dose of human painkiller is safe for an injured pet.”',
    fact: 'Many common human medicines and painkillers are toxic to pets. Control bleeding with clean gauze and contact your veterinarian promptly.',
    source: 'AVMA Pet First Aid guidance',
    lessonTitle: 'Basic pet first aid',
  },
  {
    id: 'pet-ice-bath',
    category: 'Pet Safety',
    statement: '“Ice-cold water is the fastest way to cool an overheated pet.”',
    fact: 'Never immerse an overheated pet in ice-cold water. Move the animal to a cool, quiet area, use cool (not icy) damp towels, and seek veterinary care.',
    source: 'ASPCA & RSPCA Animal Welfare guidance',
    lessonTitle: 'Recognising distress in pets',
  },
  {
    id: 'pet-collar-enough',
    category: 'Pet Safety',
    statement: '“A collar tag alone is enough to identify a lost pet.”',
    fact: 'Collars can slip off during emergencies. Combine an engraved collar tag with a registered microchip and saved identification photos.',
    source: 'AVMA Microchipping & Pet ID guidance',
    lessonTitle: 'Pet identification and records',
  },
  {
    id: 'pet-shelter-policy',
    category: 'Pet Safety',
    statement: '“All human emergency shelters automatically accept pets.”',
    fact: 'Many human shelters only allow service animals. Confirm pet-friendly shelters or boarding options ahead of time and never leave pets tethered indoors.',
    source: 'Red Cross Pet Disaster Preparedness',
    lessonTitle: 'Emergency evacuation with pets',
  },
  {
    id: 'pet-sedate-leftover',
    category: 'Pet Safety',
    statement: '“Leftover sedatives from home are a safe way to calm a panicked pet.”',
    fact: 'Do not sedate a pet using leftover medications without direct veterinary advice. Use a calm voice, a covered carrier, and a familiar unwashed shirt or blanket.',
    source: 'ASPCA Pet Stress & Noise guidance',
    lessonTitle: 'Keeping pets calm in emergencies',
  },
  {
    id: 'fire-reenter',
    category: 'Earthquakes & Fire',
    statement: '“If you left pets or valuables behind, quickly run back inside after escaping a fire.”',
    fact: 'Never re-enter a burning building for people, pets or belongings. Stay at the outdoor meeting point and tell firefighters immediately if anyone is missing.',
    source: 'Red Cross home fire guidance',
    lessonTitle: 'Escape a home fire safely',
  },
  {
    id: 'outage-candles',
    category: 'Floods & Outages',
    statement: '“Candles are a safe everyday backup light during a power outage.”',
    fact: 'Open flames increase fire and burn risks. Use flashlights or battery lanterns instead of candles.',
    source: 'Red Cross power outage guidance',
    lessonTitle: 'Stay safe in a power outage',
  },
  {
    id: 'outage-fridge',
    category: 'Floods & Outages',
    statement: '“Open the refrigerator often during a power cut to check if food is still cold.”',
    fact: 'Keep refrigerator and freezer doors closed to preserve cold air, and follow official time and temperature guidance before eating food.',
    source: 'Red Cross & WHO food safety guidance',
    lessonTitle: 'Stay safe in a power outage',
  },
  {
    id: 'comm-calls-first',
    category: 'First Aid & Kits',
    statement: '“Voice calls work better than text messages when networks are busy.”',
    fact: 'Short text messages often go through more reliably when networks are congested and help conserve battery. For immediate danger, call local emergency services.',
    source: 'Red Cross family emergency plan',
    lessonTitle: 'Build a family communication plan',
  },
];

export const mythQuizQuestions: MythQuizQuestion[] = [
  {
    id: 'quiz-generator',
    category: 'Floods & Outages',
    question: 'During a power cut, where should a generator be used?',
    options: [
      'In a garage with the door open',
      'Outside, well away from doors and windows',
      'Beside an open kitchen window',
    ],
    answerIndex: 1,
    explanation: 'Generators produce deadly carbon monoxide and must stay outside, far from doors, windows and vents.',
    lessonTitle: 'Stay safe in a power outage',
  },
  {
    id: 'quiz-pet-painkiller',
    category: 'Pet Safety',
    question: 'Your pet has a minor cut and seems painful. Which action should you avoid?',
    options: [
      'Applying gentle pressure with clean gauze',
      'Giving human painkillers from your medicine box',
      'Calling your veterinarian and using a carrier for transport',
    ],
    answerIndex: 1,
    explanation: 'Many common human medicines are toxic to pets. Stabilise safely and contact a veterinarian.',
    lessonTitle: 'Basic pet first aid',
  },
  {
    id: 'quiz-pet-heat',
    category: 'Pet Safety',
    question: 'An overheated dog is panting heavily with bright red gums. What is safest while contacting a vet?',
    options: [
      'Move to a cool quiet place and apply cool (not icy) damp towels',
      'Immerse the dog in ice-cold water immediately',
      'Keep the dog walking briskly outdoors',
    ],
    answerIndex: 0,
    explanation: 'Never immerse an overheated pet in ice-cold water; cool damp towels and prompt veterinary care are safer.',
    lessonTitle: 'Recognising distress in pets',
  },
  {
    id: 'quiz-pet-evac',
    category: 'Pet Safety',
    question: 'Authorities advise evacuating your neighbourhood. What is the safest plan for your pets?',
    options: [
      'Leave pets tethered indoors with extra food until you return',
      'Take pets in carriers or on leashes with 3 days of supplies to a pet-friendly shelter',
      'Wait behind until the storm passes',
    ],
    answerIndex: 1,
    explanation: 'Never leave pets tethered indoors. Bring carriers, leashes, 3 days of supplies and vaccination records to pre-identified pet-friendly locations.',
    lessonTitle: 'Emergency evacuation with pets',
  },
  {
    id: 'quiz-fire-smoke',
    category: 'Earthquakes & Fire',
    question: 'Smoke is filling the hallway during a home fire. How should you move toward the exit?',
    options: [
      'Stay low beneath the smoke and use the nearest safe exit',
      'Walk upright and stop to pack documents',
      'Use the lift to get downstairs faster',
    ],
    answerIndex: 0,
    explanation: 'Smoke and toxic gases rise, so air is clearer near the floor. Never use lifts or delay escape for belongings.',
    lessonTitle: 'Escape a home fire safely',
  },
  {
    id: 'quiz-earthquake-drop',
    category: 'Earthquakes & Fire',
    question: 'Strong earthquake shaking starts while you are inside a room. What should you do?',
    options: [
      'Run outside down the stairs immediately',
      'Stand in an open doorway',
      'Drop, Cover under sturdy furniture, and Hold On until shaking stops',
    ],
    answerIndex: 2,
    explanation: 'Drop, Cover and Hold On protects your head and neck from falling objects without exposing you to stair or doorway hazards.',
    lessonTitle: 'Drop, Cover and Hold On',
  },
  {
    id: 'quiz-flood-road',
    category: 'Floods & Outages',
    question: 'Moving floodwater covers a street on your planned route. What is the right choice?',
    options: [
      'Walk across slowly to test the depth first',
      'Turn around and use a safer route to higher ground',
      'Drive slowly behind a larger vehicle',
    ],
    answerIndex: 1,
    explanation: 'Never walk or drive through moving floodwater—depth and road damage cannot be judged safely.',
    lessonTitle: 'Move early during a flood',
  },
  {
    id: 'quiz-comm-text',
    category: 'First Aid & Kits',
    question: 'Phone networks are heavily congested after an emergency. How should you contact family?',
    options: [
      'Send short text messages to save battery and reduce network load',
      'Redial voice calls continuously until someone picks up',
      'Skip emergency services and message neighbours first for life-threatening danger',
    ],
    answerIndex: 0,
    explanation: 'Short text messages often pass through busy networks while conserving battery. For immediate danger, always call emergency services directly.',
    lessonTitle: 'Build a family communication plan',
  },
];
