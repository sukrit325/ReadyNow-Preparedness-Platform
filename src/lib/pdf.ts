import type { jsPDF as JsPdfType } from 'jspdf';
import { triggerBlobDownload } from './download';

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN_X = 44;
const MARGIN_TOP = 54;
const MARGIN_BOTTOM = 50;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;

const COLORS = {
  forest: [36, 66, 52] as const,
  sage: [65, 102, 66] as const,
  sageBg: [235, 243, 235] as const,
  ink: [34, 41, 37] as const,
  muted: [96, 105, 99] as const,
  border: [216, 212, 202] as const,
  cardBg: [250, 248, 243] as const,
  alertText: [154, 52, 18] as const,
  alertBg: [254, 243, 236] as const,
  alertAccent: [194, 65, 12] as const,
  white: [255, 255, 255] as const,
};

export type PdfGuideItem = {
  title: string;
  category?: string;
  content: string;
  warning?: string;
  source?: string;
  updatedAt?: string;
};

export type PdfMemberItem = {
  name: string;
  preferred?: string;
  age?: number | string;
  relation?: string;
  photo?: string;
  description?: string;
  clothing?: string;
  medical?: string;
  access?: string;
  contact?: string;
};

export type PdfPetItem = {
  name: string;
  animalType?: string;
  breed?: string;
  age?: string;
  photo?: string;
  description?: string;
  distinguishingFeatures?: string;
  allergies?: string;
  medicalConditions?: string;
  medications?: string;
  vaccinations?: string;
  vetName?: string;
  vetPhone?: string;
  microchipId?: string;
  ownerContact?: string;
};

export type PdfChecklistSection = {
  id: string;
  label: string;
  intro?: string;
  completedCount: number;
  totalCount: number;
  tasks: Array<{ task: string; completed: boolean }>;
};

export type PdfLessonItem = {
  title: string;
  category?: string;
  description?: string;
  time?: string;
  completed?: boolean;
  steps: readonly string[];
  warning?: string;
  source?: string;
  sourceUrl?: string;
};

export type PdfMythItem = {
  category?: string;
  statement: string;
  fact: string;
  source?: string;
  lessonTitle?: string;
};

export type PdfQuizItem = {
  category?: string;
  question: string;
  options: readonly string[];
  correctOption?: string;
  explanation?: string;
  lessonTitle?: string;
};

export type PdfPocketNoteItem = {
  title: string;
  category?: string;
  kind?: string;
  pinned?: boolean;
  content: string;
  warning?: string;
  source?: string;
  updatedAt?: string;
};

export type PdfInventoryItem = {
  name: string;
  category: string;
  quantity: number;
  recommended: number;
  unit: string;
  status?: string;
  expiry?: string;
  notes?: string;
};

export type PdfHouseholdProfile = {
  name?: string;
  location?: string;
  type?: string;
  members?: number;
  displayName?: string;
  email?: string;
  mode?: string;
  accessibility?: string;
  risks?: string[];
  language?: string;
  notifications?: boolean;
  learningReminders?: boolean;
  largeText?: boolean;
  reducedMotion?: boolean;
};

export type PdfContactItem = {
  role?: string;
  name: string;
  phone?: string;
  contact?: string;
  relation?: string;
  pet?: string;
  vetName?: string;
  vetPhone?: string;
};

function normalizePdfPunctuation(raw: string): string {
  return String(raw ?? '')
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/\u2014/g, ' -- ')
    .replace(/[\u2012\u2013\u2015\u2212]/g, '-')
    .replace(/[\u2022\u2023\u25E6\u2043]/g, '-')
    .replace(/\u00B7/g, ' | ')
    .replace(/\u2026/g, '...')
    .replace(/\u20B9/g, 'INR ')
    .replace(/\u00A0/g, ' ')
    .replace(/\t/g, '  ')
    .replace(/\r\n?/g, '\n');
}

function hasNonLatin1(text: string): boolean {
  return /[^\u0009\u000A\u000D\u0020-\u00FF]/.test(text);
}

function sanitizeAsciiFallback(text: string): string {
  return normalizePdfPunctuation(text).replace(/[^\u000A\u0020-\u00FF]/g, '');
}

function renderUnicodeLinePng(
  text: string,
  fontSizePt: number,
  bold: boolean,
  color: readonly [number, number, number],
  maxWidthPt: number,
): { dataUrl: string; widthPt: number; heightPt: number } | null {
  if (typeof document === 'undefined') return null;
  try {
    const scale = 2;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const pxFont = Math.round(fontSizePt * 1.333);
    const fontStr = `${bold ? '700' : '400'} ${pxFont}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.font = fontStr;
    const measured = Math.min(Math.ceil(ctx.measureText(text).width) + 4, Math.ceil(maxWidthPt * 1.333));
    const lineHeightPx = Math.ceil(pxFont * 1.35);
    canvas.width = Math.max(10, measured * scale);
    canvas.height = Math.max(10, lineHeightPx * scale);
    ctx.scale(scale, scale);
    ctx.font = fontStr;
    ctx.fillStyle = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
    ctx.textBaseline = 'top';
    ctx.fillText(text, 0, Math.round(pxFont * 0.12), Math.ceil(maxWidthPt * 1.333));
    return {
      dataUrl: canvas.toDataURL('image/png'),
      widthPt: measured / 1.333,
      heightPt: lineHeightPx / 1.333,
    };
  } catch {
    return null;
  }
}

class PdfWriter {
  readonly doc: JsPdfType;
  y: number;
  private docTitle: string;

  constructor(JsPdfCtor: typeof import('jspdf').jsPDF, title: string, subtitle: string, language: string) {
    this.doc = new JsPdfCtor({ orientation: 'portrait', unit: 'pt', format: 'a4', compress: true });
    this.docTitle = normalizePdfPunctuation(title);
    this.y = MARGIN_TOP;
    this.drawCoverHeader(title, subtitle, language);
  }

  private drawCoverHeader(title: string, subtitle: string, language: string) {
    const d = this.doc;
    d.setFillColor(...COLORS.forest);
    d.rect(0, 0, PAGE_WIDTH, 10, 'F');

    d.setFillColor(...COLORS.sageBg);
    d.roundedRect(MARGIN_X, this.y - 14, CONTENT_WIDTH, 86, 8, 8, 'F');

    d.setFont('helvetica', 'bold');
    d.setFontSize(9);
    d.setTextColor(...COLORS.sage);
    d.text('READYNOW  |  EMERGENCY PREPAREDNESS', MARGIN_X + 16, this.y + 4);

    d.setFont('helvetica', 'bold');
    d.setFontSize(18);
    d.setTextColor(...COLORS.forest);
    const cleanTitle = sanitizeAsciiFallback(title) || 'ReadyNow Export';
    d.text(cleanTitle, MARGIN_X + 16, this.y + 26);

    d.setFont('helvetica', 'normal');
    d.setFontSize(9.5);
    d.setTextColor(...COLORS.muted);
    const subLines = d.splitTextToSize(sanitizeAsciiFallback(subtitle), CONTENT_WIDTH - 32);
    d.text(subLines.slice(0, 2), MARGIN_X + 16, this.y + 43);

    const stamp = `Generated: ${new Date().toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })}  |  Language: ${language.toUpperCase()}`;
    d.setFontSize(8);
    d.text(stamp, MARGIN_X + 16, this.y + 62);

    this.y += 92;
  }

  private addContinuationPage() {
    this.doc.addPage();
    this.doc.setFillColor(...COLORS.forest);
    this.doc.rect(0, 0, PAGE_WIDTH, 5, 'F');
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(8.5);
    this.doc.setTextColor(...COLORS.muted);
    this.doc.text(sanitizeAsciiFallback(this.docTitle), MARGIN_X, 30);
    this.doc.setDrawColor(...COLORS.border);
    this.doc.setLineWidth(0.5);
    this.doc.line(MARGIN_X, 36, PAGE_WIDTH - MARGIN_X, 36);
    this.y = MARGIN_TOP;
  }

  ensureSpace(height: number) {
    if (this.y + height > PAGE_HEIGHT - MARGIN_BOTTOM) {
      this.addContinuationPage();
    }
  }

  private splitText(text: string, width: number, fontSize: number, bold = false): string[] {
    const normalized = normalizePdfPunctuation(text);
    this.doc.setFont('helvetica', bold ? 'bold' : 'normal');
    this.doc.setFontSize(fontSize);
    const paragraphs = normalized.split('\n');
    const lines: string[] = [];
    for (const para of paragraphs) {
      if (!para.trim()) {
        lines.push('');
        continue;
      }
      if (hasNonLatin1(para)) {
        // Approximate wrap at word boundaries for mixed/non-Latin scripts.
        const words = para.split(/\s+/);
        let current = '';
        const maxChars = Math.max(24, Math.floor(width / (fontSize * 0.55)));
        for (const w of words) {
          if (current && current.length + 1 + w.length > maxChars) {
            lines.push(current);
            current = w;
          } else {
            current = current ? `${current} ${w}` : w;
          }
        }
        if (current) lines.push(current);
      } else {
        const wrapped = this.doc.splitTextToSize(para, width) as string[];
        lines.push(...wrapped);
      }
    }
    return lines;
  }

  private drawLine(
    line: string,
    x: number,
    y: number,
    fontSize: number,
    bold: boolean,
    color: readonly [number, number, number],
    maxWidth: number,
  ) {
    if (!line) return;
    if (hasNonLatin1(line)) {
      const rendered = renderUnicodeLinePng(line, fontSize, bold, color, maxWidth);
      if (rendered) {
        this.doc.addImage(rendered.dataUrl, 'PNG', x, y - fontSize * 0.85, rendered.widthPt, rendered.heightPt);
        return;
      }
    }
    this.doc.setFont('helvetica', bold ? 'bold' : 'normal');
    this.doc.setFontSize(fontSize);
    this.doc.setTextColor(...color);
    this.doc.text(sanitizeAsciiFallback(line), x, y);
  }

  writeParagraph(
    text: string,
    options?: {
      x?: number;
      width?: number;
      fontSize?: number;
      lineHeight?: number;
      bold?: boolean;
      color?: readonly [number, number, number];
      gapAfter?: number;
    },
  ) {
    const x = options?.x ?? MARGIN_X;
    const width = options?.width ?? CONTENT_WIDTH;
    const fontSize = options?.fontSize ?? 9.5;
    const lineHeight = options?.lineHeight ?? Math.round(fontSize * 1.42);
    const bold = options?.bold ?? false;
    const color = options?.color ?? COLORS.ink;
    const lines = this.splitText(text, width, fontSize, bold);

    for (const line of lines) {
      if (line === '') {
        this.y += Math.round(lineHeight * 0.5);
        continue;
      }
      this.ensureSpace(lineHeight + 4);
      this.drawLine(line, x, this.y, fontSize, bold, color, width);
      this.y += lineHeight;
    }
    if (options?.gapAfter) this.y += options.gapAfter;
  }

  sectionHeading(title: string, badge?: string) {
    this.ensureSpace(44);
    this.y += 8;
    if (badge) {
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(8);
      this.doc.setTextColor(...COLORS.sage);
      this.doc.text(sanitizeAsciiFallback(badge.toUpperCase()), MARGIN_X, this.y);
      this.y += 13;
    }
    this.drawLine(normalizePdfPunctuation(title), MARGIN_X, this.y, 13, true, COLORS.forest, CONTENT_WIDTH);
    this.y += 6;
    this.doc.setDrawColor(...COLORS.forest);
    this.doc.setLineWidth(1.2);
    this.doc.line(MARGIN_X, this.y, PAGE_WIDTH - MARGIN_X, this.y);
    this.y += 14;
  }

  subHeading(title: string, meta?: string, rightInset = 0) {
    const maxWidth = CONTENT_WIDTH - rightInset;
    this.ensureSpace(34);
    this.drawLine(normalizePdfPunctuation(title), MARGIN_X, this.y, 11, true, COLORS.ink, maxWidth);
    this.y += 14;
    if (meta) {
      this.drawLine(normalizePdfPunctuation(meta), MARGIN_X, this.y, 8.5, false, COLORS.muted, maxWidth);
      this.y += 13;
    }
  }

  calloutWarning(label: string, text: string) {
    if (!text.trim()) return;
    const innerWidth = CONTENT_WIDTH - 24;
    const fontSize = 9;
    const lineHeight = 13;
    const lines = this.splitText(text, innerWidth, fontSize, false);
    const boxHeight = 24 + lines.length * lineHeight;

    if (boxHeight < PAGE_HEIGHT - MARGIN_TOP - MARGIN_BOTTOM - 20) {
      this.ensureSpace(boxHeight + 8);
      this.doc.setFillColor(...COLORS.alertBg);
      this.doc.roundedRect(MARGIN_X, this.y - 10, CONTENT_WIDTH, boxHeight, 4, 4, 'F');
      this.doc.setFillColor(...COLORS.alertAccent);
      this.doc.rect(MARGIN_X, this.y - 10, 4, boxHeight, 'F');

      this.drawLine(normalizePdfPunctuation(label), MARGIN_X + 12, this.y + 4, 8.5, true, COLORS.alertText, innerWidth);
      let lineY = this.y + 18;
      for (const line of lines) {
        this.drawLine(line, MARGIN_X + 12, lineY, fontSize, false, COLORS.alertText, innerWidth);
        lineY += lineHeight;
      }
      this.y += boxHeight + 4;
    } else {
      this.writeParagraph(`${label}: ${text}`, { color: COLORS.alertText, fontSize: 9, gapAfter: 6 });
    }
  }

  keyValueRow(label: string, value: string, alert = false, rightInset = 0) {
    const cleanVal = value?.trim() || 'Not recorded';
    this.ensureSpace(24);
    this.drawLine(`${normalizePdfPunctuation(label)}:`, MARGIN_X + 8, this.y, 8.5, true, COLORS.muted, 140);
    this.writeParagraph(cleanVal, {
      x: MARGIN_X + 150,
      width: CONTENT_WIDTH - 158 - rightInset,
      fontSize: 9.5,
      lineHeight: 13,
      color: alert ? COLORS.alertText : COLORS.ink,
      gapAfter: 3,
    });
  }

  checklistItem(task: string, completed: boolean) {
    const textWidth = CONTENT_WIDTH - 24;
    const lines = this.splitText(task, textWidth, 9.5, false);
    const needed = Math.max(16, lines.length * 13 + 3);
    this.ensureSpace(needed);

    const boxY = this.y - 8;
    if (completed) {
      this.doc.setFillColor(...COLORS.sage);
      this.doc.roundedRect(MARGIN_X + 4, boxY, 9, 9, 1.5, 1.5, 'F');
      this.doc.setDrawColor(...COLORS.white);
      this.doc.setLineWidth(1.2);
      this.doc.line(MARGIN_X + 6, boxY + 4.5, MARGIN_X + 7.8, boxY + 6.5);
      this.doc.line(MARGIN_X + 7.8, boxY + 6.5, MARGIN_X + 11.2, boxY + 2.5);
    } else {
      this.doc.setDrawColor(...COLORS.muted);
      this.doc.setLineWidth(0.9);
      this.doc.roundedRect(MARGIN_X + 4, boxY, 9, 9, 1.5, 1.5, 'S');
    }

    for (const line of lines) {
      this.drawLine(line, MARGIN_X + 20, this.y, 9.5, false, completed ? COLORS.muted : COLORS.ink, textWidth);
      this.y += 13;
    }
    this.y += 2;
  }

  tryAddPhoto(photo: string | undefined, size = 54): boolean {
    if (!photo || !photo.startsWith('data:image/')) return false;
    try {
      const match = photo.match(/^data:image\/(png|jpe?g|webp);base64,/i);
      if (!match) return false;
      const format = match[1].toUpperCase() === 'JPG' ? 'JPEG' : match[1].toUpperCase();
      this.ensureSpace(size + 8);
      this.doc.addImage(photo, format, PAGE_WIDTH - MARGIN_X - size, this.y - 6, size, size);
      return true;
    } catch {
      return false;
    }
  }

  divider() {
    this.ensureSpace(12);
    this.doc.setDrawColor(...COLORS.border);
    this.doc.setLineWidth(0.6);
    this.doc.line(MARGIN_X, this.y, PAGE_WIDTH - MARGIN_X, this.y);
    this.y += 12;
  }

  finalizeBlob(): Blob {
    const pageCount = this.doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i += 1) {
      this.doc.setPage(i);
      this.doc.setDrawColor(...COLORS.border);
      this.doc.setLineWidth(0.5);
      this.doc.line(MARGIN_X, PAGE_HEIGHT - 34, PAGE_WIDTH - MARGIN_X, PAGE_HEIGHT - 34);
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(8);
      this.doc.setTextColor(...COLORS.muted);
      this.doc.text('ReadyNow  |  Private offline preparedness export', MARGIN_X, PAGE_HEIGHT - 22);
      this.doc.text(`Page ${i} of ${pageCount}`, PAGE_WIDTH - MARGIN_X, PAGE_HEIGHT - 22, { align: 'right' });
    }
    return this.doc.output('blob');
  }
}

export function formatChecklistSections(
  hazards: ReadonlyArray<{ id: string; label: string; intro: string; tasks: readonly string[] }>,
  progressMap: Record<string, boolean[]>,
): PdfChecklistSection[] {
  return hazards.map((hazard) => {
    const flags = progressMap[hazard.id] || [];
    const tasks = hazard.tasks.map((task, index) => ({
      task,
      completed: Boolean(flags[index]),
    }));
    return {
      id: hazard.id,
      label: hazard.label,
      intro: hazard.intro,
      completedCount: tasks.filter((item) => item.completed).length,
      totalCount: tasks.length,
      tasks,
    };
  });
}

export function renderHandbookSection(pdf: PdfWriter, data: { quickGuides: PdfGuideItem[]; petQuickGuides: PdfGuideItem[] }) {
  pdf.sectionHeading('Emergency Quick Guides', 'Handbook');
  for (const guide of data.quickGuides) {
    pdf.subHeading(guide.title, [guide.category, guide.updatedAt].filter(Boolean).join('  |  '));
    pdf.writeParagraph(guide.content, { gapAfter: 5 });
    if (guide.warning) pdf.calloutWarning('Safety Warning', guide.warning);
    if (guide.source) pdf.writeParagraph(`Source: ${guide.source}`, { fontSize: 8.5, color: COLORS.muted, gapAfter: 6 });
    pdf.divider();
  }
  if (data.petQuickGuides.length > 0) {
    pdf.sectionHeading('Pet Emergency Quick Guides', 'Pet Safety');
    for (const guide of data.petQuickGuides) {
      pdf.subHeading(guide.title, [guide.category, guide.updatedAt].filter(Boolean).join('  |  '));
      pdf.writeParagraph(guide.content, { gapAfter: 5 });
      if (guide.warning) pdf.calloutWarning('Safety Warning', guide.warning);
      if (guide.source) pdf.writeParagraph(`Source: ${guide.source}`, { fontSize: 8.5, color: COLORS.muted, gapAfter: 6 });
      pdf.divider();
    }
  }
}

export function renderFamilySection(
  pdf: PdfWriter,
  data: { household?: PdfHouseholdProfile | null; members: PdfMemberItem[] },
) {
  pdf.sectionHeading('Household & Family Profiles', 'Family Information');
  if (data.household) {
    if (data.household.name) pdf.keyValueRow('Household Name', data.household.name);
    if (data.household.location) pdf.keyValueRow('Location', data.household.location);
    if (data.household.type) pdf.keyValueRow('Household Type', data.household.type);
    if (data.household.accessibility) pdf.keyValueRow('Accessibility Notes', data.household.accessibility);
    if (data.household.risks?.length) pdf.keyValueRow('Local Risks', data.household.risks.join(', '));
    pdf.divider();
  }
  if (!data.members.length) {
    pdf.writeParagraph('No family profiles saved yet.', { color: COLORS.muted, gapAfter: 8 });
    return;
  }
  for (const member of data.members) {
    pdf.ensureSpace(95);
    const hasPhoto = pdf.tryAddPhoto(member.photo, 48);
    const inset = hasPhoto ? 58 : 0;
    const meta = [member.relation, member.age !== undefined ? `${member.age} years` : '', member.preferred ? `Preferred: ${member.preferred}` : '']
      .filter(Boolean)
      .join('  |  ');
    pdf.subHeading(member.name, meta, inset);
    if (member.description) pdf.keyValueRow('Physical Description', member.description, false, inset);
    if (member.clothing) pdf.keyValueRow('Recent Clothing', member.clothing, false, inset);
    if (member.medical) pdf.keyValueRow('Medical Alerts', member.medical, true);
    if (member.access) pdf.keyValueRow('Access Needs', member.access);
    if (member.contact) pdf.keyValueRow('Emergency Contact', member.contact);
    pdf.divider();
  }
}

export function renderPetsSection(
  pdf: PdfWriter,
  data: {
    pets: PdfPetItem[];
    checklists?: PdfChecklistSection[];
    guides?: PdfGuideItem[];
    lessons?: PdfLessonItem[];
  },
) {
  pdf.sectionHeading('Pet Profiles & Identification', 'Pet Safety');
  if (!data.pets.length) {
    pdf.writeParagraph('No pet profiles saved yet.', { color: COLORS.muted, gapAfter: 8 });
  } else {
    for (const pet of data.pets) {
      pdf.ensureSpace(110);
      const hasPhoto = pdf.tryAddPhoto(pet.photo, 48);
      const inset = hasPhoto ? 58 : 0;
      const meta = [pet.animalType, pet.breed, pet.age].filter(Boolean).join('  |  ');
      pdf.subHeading(pet.name, meta, inset);
      if (pet.microchipId) pdf.keyValueRow('Microchip / Tag', pet.microchipId, false, inset);
      if (pet.description) pdf.keyValueRow('Description', pet.description, false, inset);
      if (pet.distinguishingFeatures) pdf.keyValueRow('Distinguishing Marks', pet.distinguishingFeatures);
      if (pet.allergies) pdf.keyValueRow('Allergies', pet.allergies, true);
      if (pet.medicalConditions) pdf.keyValueRow('Medical Conditions', pet.medicalConditions, true);
      if (pet.medications) pdf.keyValueRow('Medications', pet.medications);
      if (pet.vaccinations) pdf.keyValueRow('Vaccinations', pet.vaccinations);
      if (pet.vetName || pet.vetPhone) {
        pdf.keyValueRow('Veterinarian', [pet.vetName, pet.vetPhone].filter(Boolean).join(' | '));
      }
      if (pet.ownerContact) pdf.keyValueRow('Owner Contact', pet.ownerContact);
      pdf.divider();
    }
  }

  if (data.checklists?.length) {
    renderChecklistsSection(pdf, { pets: data.checklists }, 'Pet Emergency Checklists');
  }
  if (data.guides?.length) {
    pdf.sectionHeading('Pet Emergency Quick Guides', 'Pet Safety');
    for (const guide of data.guides) {
      pdf.subHeading(guide.title, guide.source);
      pdf.writeParagraph(guide.content, { gapAfter: 5 });
      if (guide.warning) pdf.calloutWarning('Safety Warning', guide.warning);
      pdf.divider();
    }
  }
  if (data.lessons?.length) {
    renderLessonsList(pdf, 'Pet Safety Lessons', data.lessons);
  }
}

export function renderContactsSection(
  pdf: PdfWriter,
  data: {
    emergency: string;
    householdContacts: PdfContactItem[];
    memberContacts: PdfContactItem[];
    veterinarians: PdfContactItem[];
  },
) {
  pdf.sectionHeading('Emergency Contacts', 'Contacts');
  pdf.calloutWarning('Immediate Emergency Services', `National Emergency Number: ${data.emergency}. Call immediately if anyone is in danger.`);

  if (data.householdContacts.length > 0) {
    pdf.subHeading('Household Emergency Contacts');
    for (const c of data.householdContacts) {
      pdf.keyValueRow(c.role || 'Contact', [c.name, c.phone].filter(Boolean).join('  |  '));
    }
    pdf.divider();
  }

  if (data.memberContacts.length > 0) {
    pdf.subHeading('Family Member Emergency Contacts');
    for (const m of data.memberContacts) {
      pdf.keyValueRow(m.name + (m.relation ? ` (${m.relation})` : ''), m.contact || 'Not recorded');
    }
    pdf.divider();
  }

  if (data.veterinarians.length > 0) {
    pdf.subHeading('Veterinary Contacts');
    for (const v of data.veterinarians) {
      pdf.keyValueRow(v.pet ? `Pet: ${v.pet}` : 'Veterinarian', [v.vetName, v.vetPhone].filter(Boolean).join('  |  '));
    }
    pdf.divider();
  }
}

function renderLessonsList(pdf: PdfWriter, heading: string, lessons: PdfLessonItem[], completedIds: string[] = []) {
  pdf.sectionHeading(heading, 'ReadyNow Academy');
  for (const lesson of lessons) {
    const done = lesson.completed || false;
    const metaParts = [lesson.category, lesson.time, done ? 'Completed' : ''].filter(Boolean);
    pdf.subHeading(lesson.title, metaParts.join('  |  '));
    if (lesson.description) pdf.writeParagraph(lesson.description, { gapAfter: 5 });
    lesson.steps.forEach((step, idx) => {
      pdf.writeParagraph(`${idx + 1}. ${step}`, { x: MARGIN_X + 10, width: CONTENT_WIDTH - 10, gapAfter: 2 });
    });
    if (lesson.warning) {
      pdf.y += 4;
      pdf.calloutWarning('Important Safety Warning', lesson.warning);
    }
    if (lesson.source) {
      pdf.writeParagraph(`Reference: ${lesson.source}${lesson.sourceUrl ? ` (${lesson.sourceUrl})` : ''}`, {
        fontSize: 8.5,
        color: COLORS.muted,
        gapAfter: 6,
      });
    }
    pdf.divider();
  }
  void completedIds;
}

export function renderAcademySection(
  pdf: PdfWriter,
  data: {
    completedLessonIds: string[];
    lessons: PdfLessonItem[];
    petLessons: PdfLessonItem[];
    savedPocketLessons: PdfPocketNoteItem[];
  },
) {
  const doneSet = new Set(data.completedLessonIds);
  const coreLessons = data.lessons.map((l) => ({
    ...l,
    completed: l.completed || doneSet.has(l.title) || doneSet.has(l.title.toLowerCase()),
  }));
  renderLessonsList(pdf, 'Core Preparedness Lessons', coreLessons, data.completedLessonIds);
  if (data.petLessons.length > 0) {
    renderLessonsList(pdf, 'Pet Safety Lessons', data.petLessons);
  }
  if (data.savedPocketLessons.length > 0) {
    pdf.sectionHeading('Saved Academy Notes', 'Pocket Guide');
    for (const note of data.savedPocketLessons) {
      pdf.subHeading(note.title, [note.category, note.updatedAt].filter(Boolean).join('  |  '));
      pdf.writeParagraph(note.content, { gapAfter: 5 });
      if (note.source) pdf.writeParagraph(`Source: ${note.source}`, { fontSize: 8.5, color: COLORS.muted, gapAfter: 6 });
      pdf.divider();
    }
  }
}

export function renderChecklistsSection(
  pdf: PdfWriter,
  data: { household?: PdfChecklistSection[]; pets?: PdfChecklistSection[] },
  headingOverride?: string,
) {
  if (data.household?.length) {
    pdf.sectionHeading(headingOverride || 'Household Emergency Checklists', 'Checklists');
    for (const section of data.household) {
      pdf.subHeading(
        `${section.label} (${section.completedCount} of ${section.totalCount} complete)`,
        section.intro,
      );
      for (const item of section.tasks) {
        pdf.checklistItem(item.task, item.completed);
      }
      pdf.divider();
    }
  }
  if (data.pets?.length) {
    pdf.sectionHeading(headingOverride || 'Pet Emergency Checklists', 'Pet Checklists');
    for (const section of data.pets) {
      pdf.subHeading(
        `${section.label} (${section.completedCount} of ${section.totalCount} complete)`,
        section.intro,
      );
      for (const item of section.tasks) {
        pdf.checklistItem(item.task, item.completed);
      }
      pdf.divider();
    }
  }
}

export function renderPocketNotesSection(pdf: PdfWriter, notes: PdfPocketNoteItem[]) {
  if (!notes.length) {
    pdf.sectionHeading('Pocket Guide Notes', 'Offline Notebook');
    pdf.writeParagraph('No notes saved in Pocket Guide yet.', { color: COLORS.muted, gapAfter: 8 });
    return;
  }

  const groups: Array<{ title: string; eyebrow: string; items: PdfPocketNoteItem[] }> = [
    { title: 'Pinned Notes', eyebrow: 'Fast Access', items: notes.filter((n) => n.pinned) },
    { title: 'My Emergency Notes', eyebrow: 'Personal Notes', items: notes.filter((n) => n.kind === 'personal') },
    { title: 'ReadyNow Quick Guides', eyebrow: 'Verified References', items: notes.filter((n) => n.kind === 'quick') },
    { title: 'Saved Learning Notes', eyebrow: 'From ReadyNow Academy', items: notes.filter((n) => n.kind === 'saved') },
  ];

  const grouped = groups.some((g) => g.items.length > 0) ? groups : [{ title: 'Pocket Guide Notes', eyebrow: 'Notes', items: notes }];
  for (const group of grouped) {
    if (!group.items.length) continue;
    pdf.sectionHeading(group.title, group.eyebrow);
    for (const note of group.items) {
      const meta = [note.category, note.pinned ? 'Pinned' : '', note.updatedAt].filter(Boolean).join('  |  ');
      pdf.subHeading(note.title, meta);
      pdf.writeParagraph(note.content, { gapAfter: 5 });
      if (note.warning) pdf.calloutWarning('Safety Warning', note.warning);
      if (note.source) pdf.writeParagraph(`Source: ${note.source}`, { fontSize: 8.5, color: COLORS.muted, gapAfter: 6 });
      pdf.divider();
    }
  }
}

export function renderMythsSection(
  pdf: PdfWriter,
  data: { myths: PdfMythItem[]; quizQuestions: PdfQuizItem[] },
) {
  pdf.sectionHeading('Myths vs. Verified Facts', 'MythBuster');
  for (const myth of data.myths) {
    pdf.subHeading(myth.statement, [myth.category, myth.lessonTitle ? `Lesson: ${myth.lessonTitle}` : ''].filter(Boolean).join('  |  '));
    pdf.writeParagraph(`Fact: ${myth.fact}`, { gapAfter: 4 });
    if (myth.source) pdf.writeParagraph(`Source: ${myth.source}`, { fontSize: 8.5, color: COLORS.muted, gapAfter: 6 });
    pdf.divider();
  }
  if (data.quizQuestions.length > 0) {
    pdf.sectionHeading('Knowledge Check Answers', 'MythBuster Quiz');
    data.quizQuestions.forEach((q, idx) => {
      pdf.subHeading(`Q${idx + 1}. ${q.question}`, q.category);
      if (q.correctOption) pdf.writeParagraph(`Correct Answer: ${q.correctOption}`, { bold: true, color: COLORS.sage, gapAfter: 3 });
      if (q.explanation) pdf.writeParagraph(q.explanation, { gapAfter: 5 });
      pdf.divider();
    });
  }
}

export function renderInventorySection(pdf: PdfWriter, items: PdfInventoryItem[]) {
  pdf.sectionHeading('Emergency Essentials Inventory', 'Supplies');
  if (!items.length) {
    pdf.writeParagraph('No supply items tracked.', { color: COLORS.muted, gapAfter: 8 });
    return;
  }
  for (const item of items) {
    const resolvedStatus =
      item.status && item.status !== 'Auto'
        ? item.status
        : item.quantity === 0
          ? 'Out of stock'
          : item.quantity < item.recommended
            ? 'Running low'
            : 'Available';
    const meta = `${item.category}  |  Status: ${resolvedStatus}${item.expiry ? `  |  Expiry: ${item.expiry}` : ''}`;
    pdf.subHeading(`${item.name}: ${item.quantity} / ${item.recommended} ${item.unit}`, meta);
    if (item.notes) pdf.writeParagraph(item.notes, { fontSize: 9, color: COLORS.muted, gapAfter: 4 });
    pdf.divider();
  }
}

async function createPdfWriter(title: string, subtitle: string, language: string): Promise<PdfWriter> {
  const { jsPDF } = await import('jspdf');
  return new PdfWriter(jsPDF, title, subtitle, language);
}

export async function downloadPocketGuidePdf(notes: PdfPocketNoteItem[], language: string) {
  const pdf = await createPdfWriter(
    'ReadyNow Pocket Guide',
    'Your personal emergency notes, quick guides and saved safety lessons.',
    language,
  );
  renderPocketNotesSection(pdf, notes);
  triggerBlobDownload('readynow-pocket-guide-backup.pdf', pdf.finalizeBlob());
}

export async function downloadHouseholdDataPdf(data: {
  language: string;
  household: PdfHouseholdProfile;
  members: PdfMemberItem[];
  pets: PdfPetItem[];
  contacts: PdfContactItem[];
  householdChecklists: PdfChecklistSection[];
  petChecklists: PdfChecklistSection[];
  inventory: PdfInventoryItem[];
  notes: PdfPocketNoteItem[];
}) {
  const pdf = await createPdfWriter(
    'ReadyNow Household Preparedness Plan',
    `${data.household.name || 'Household'} — Complete family, pet, contact, checklist and supply record.`,
    data.language,
  );
  renderFamilySection(pdf, { household: data.household, members: data.members });
  renderContactsSection(pdf, {
    emergency: '112',
    householdContacts: data.contacts,
    memberContacts: data.members.map((m) => ({ name: m.name, relation: m.relation, contact: m.contact })),
    veterinarians: data.pets.map((p) => ({ name: p.name, pet: p.name, vetName: p.vetName, vetPhone: p.vetPhone })),
  });
  renderPetsSection(pdf, { pets: data.pets });
  renderChecklistsSection(pdf, { household: data.householdChecklists, pets: data.petChecklists });
  renderInventorySection(pdf, data.inventory);
  renderPocketNotesSection(pdf, data.notes);
  triggerBlobDownload('readynow-household-data.pdf', pdf.finalizeBlob());
}

export async function downloadOfflineResourcePdf(
  resourceId: string,
  title: string,
  description: string,
  language: string,
  data: unknown,
) {
  const pdf = await createPdfWriter(title, description, language);
  const d = data as Record<string, unknown>;
  if (resourceId === 'handbook') {
    renderHandbookSection(pdf, d as { quickGuides: PdfGuideItem[]; petQuickGuides: PdfGuideItem[] });
  } else if (resourceId === 'family') {
    renderFamilySection(pdf, d as { household?: PdfHouseholdProfile | null; members: PdfMemberItem[] });
  } else if (resourceId === 'pets') {
    renderPetsSection(pdf, d as { pets: PdfPetItem[]; checklists?: PdfChecklistSection[]; guides?: PdfGuideItem[]; lessons?: PdfLessonItem[] });
  } else if (resourceId === 'contacts') {
    renderContactsSection(
      pdf,
      d as {
        emergency: string;
        householdContacts: PdfContactItem[];
        memberContacts: PdfContactItem[];
        veterinarians: PdfContactItem[];
      },
    );
  } else if (resourceId === 'academy') {
    renderAcademySection(
      pdf,
      d as {
        completedLessonIds: string[];
        lessons: PdfLessonItem[];
        petLessons: PdfLessonItem[];
        savedPocketLessons: PdfPocketNoteItem[];
      },
    );
  } else if (resourceId === 'checklists') {
    renderChecklistsSection(pdf, d as { household?: PdfChecklistSection[]; pets?: PdfChecklistSection[] });
  } else if (resourceId === 'pocket') {
    renderPocketNotesSection(pdf, ((d as { notes?: PdfPocketNoteItem[] }).notes) || []);
  } else if (resourceId === 'myths') {
    renderMythsSection(pdf, d as { myths: PdfMythItem[]; quizQuestions: PdfQuizItem[] });
  }
  triggerBlobDownload(`readynow-${resourceId}.pdf`, pdf.finalizeBlob());
}

export async function downloadOfflineKitBundlePdf(
  language: string,
  resources: Record<string, { title: string; description: string; data: unknown }>,
) {
  const pdf = await createPdfWriter(
    'ReadyNow Complete Offline Kit',
    'All 8 preparedness guides, family & pet profiles, contacts, checklists, notes and myth facts.',
    language,
  );
  if (resources.handbook) {
    renderHandbookSection(pdf, resources.handbook.data as { quickGuides: PdfGuideItem[]; petQuickGuides: PdfGuideItem[] });
  }
  if (resources.family) {
    renderFamilySection(pdf, resources.family.data as { household?: PdfHouseholdProfile | null; members: PdfMemberItem[] });
  }
  if (resources.contacts) {
    renderContactsSection(
      pdf,
      resources.contacts.data as {
        emergency: string;
        householdContacts: PdfContactItem[];
        memberContacts: PdfContactItem[];
        veterinarians: PdfContactItem[];
      },
    );
  }
  if (resources.pets) {
    renderPetsSection(
      pdf,
      resources.pets.data as { pets: PdfPetItem[]; checklists?: PdfChecklistSection[]; guides?: PdfGuideItem[]; lessons?: PdfLessonItem[] },
    );
  }
  if (resources.checklists) {
    renderChecklistsSection(
      pdf,
      resources.checklists.data as { household?: PdfChecklistSection[]; pets?: PdfChecklistSection[] },
    );
  }
  if (resources.pocket) {
    renderPocketNotesSection(pdf, ((resources.pocket.data as { notes?: PdfPocketNoteItem[] }).notes) || []);
  }
  if (resources.academy) {
    renderAcademySection(
      pdf,
      resources.academy.data as {
        completedLessonIds: string[];
        lessons: PdfLessonItem[];
        petLessons: PdfLessonItem[];
        savedPocketLessons: PdfPocketNoteItem[];
      },
    );
  }
  if (resources.myths) {
    renderMythsSection(pdf, resources.myths.data as { myths: PdfMythItem[]; quizQuestions: PdfQuizItem[] });
  }
  triggerBlobDownload('readynow-offline-kit.pdf', pdf.finalizeBlob());
}
