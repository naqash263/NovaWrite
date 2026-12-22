// Shared CV helpers: section order / visibility, date formatting, the optional
// Gulf personal-details line and bullet parsing. Used by the preview, PDF and Word exports.
import type { CVData } from './cv-form';

export const SECTION_KEYS = [
  'summary',
  'experience',
  'education',
  'skills',
  'projects',
  'certificates',
  'achievements',
  'languages',
  'interests',
  'references',
  'custom',
] as const;

export type SectionKey = (typeof SECTION_KEYS)[number];

/** Heading used in the built-in template, the PDF and the Word file. */
export const SECTION_TITLES: Record<SectionKey, string> = {
  summary: 'Profile',
  experience: 'Experience',
  education: 'Education',
  skills: 'Skills',
  projects: 'Projects',
  certificates: 'Certifications',
  achievements: 'Achievements',
  languages: 'Languages',
  interests: 'Interests',
  references: 'References',
  custom: 'Additional sections',
};

export interface CvLayout {
  order: SectionKey[];
  hidden: SectionKey[];
}

export const defaultCvLayout: CvLayout = { order: [...SECTION_KEYS], hidden: [] };

const isSectionKey = (value: unknown): value is SectionKey => typeof value === 'string' && (SECTION_KEYS as readonly string[]).includes(value);

/** Accepts anything (saved or imported JSON) and returns a complete, valid layout. */
export function normalizeLayout(value: unknown): CvLayout {
  const raw = (value && typeof value === 'object' ? value : {}) as Partial<Record<keyof CvLayout, unknown>>;
  const order = Array.isArray(raw.order) ? raw.order.filter(isSectionKey) : [];
  const unique = [...new Set(order)];
  for (const key of SECTION_KEYS) if (!unique.includes(key)) unique.push(key);
  const hidden = Array.isArray(raw.hidden) ? [...new Set(raw.hidden.filter(isSectionKey))] : [];
  return { order: unique, hidden };
}

/** Moves a section one place up (-1) or down (+1). */
export function moveSection(layout: CvLayout, key: SectionKey, direction: -1 | 1): CvLayout {
  const order = [...layout.order];
  const from = order.indexOf(key);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= order.length) return layout;
  [order[from], order[to]] = [order[to], order[from]];
  return { ...layout, order };
}

/** Returns the CV with hidden sections emptied, so every template and export leaves them out. */
export function applyHiddenSections(data: CVData, hidden: SectionKey[]): CVData {
  if (!hidden.length) return data;
  const out = { ...data };
  for (const key of hidden) {
    if (key === 'summary') out.professionalSummary = '';
    else if (key === 'experience') out.workExperience = [];
    else if (key === 'skills') out.skills = '';
    else if (key === 'custom') out.customSections = [];
    else out[key] = [];
  }
  return out;
}

/** The user's own sections (Volunteering, Publications, …) that have a title and some text. */
export function customSections(data: Partial<CVData>): { title: string; content: string }[] {
  return (Array.isArray(data.customSections) ? data.customSections : [])
    .map((s) => ({ title: String(s?.title ?? '').trim(), content: String(s?.content ?? '').trim() }))
    .filter((s) => s.title && s.content);
}

/** LinkedIn and website as shown on a CV: no "https://www." and no trailing slash. */
export function profileLinks(data: Partial<CVData>): string[] {
  return [data.linkedin, data.website]
    .map((v) => String(v ?? '').trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, ''))
    .filter(Boolean);
}

/** Swaps an entry with its neighbour; returns the same array when it cannot move. */
export function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const to = index + direction;
  if (index < 0 || to < 0 || to >= items.length) return items;
  const next = [...items];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

/** "2021-03", "Mar 2021" or "2021" as a month number for sorting and checks; null when unreadable. */
export function monthNumber(value: unknown): number | null {
  const text = String(value ?? '').trim();
  const iso = /^(\d{4})-(\d{2})/.exec(text);
  if (iso) return Number(iso[1]) * 12 + Number(iso[2]) - 1;
  const named = /^([A-Za-z]{3})[a-z]*\.?,? (\d{4})$/.exec(text);
  const month = named ? MONTHS.findIndex((m) => m.toLowerCase() === named[1].toLowerCase()) : -1;
  if (named && month >= 0) return Number(named[2]) * 12 + month;
  return /^\d{4}$/.test(text) ? Number(text) * 12 : null;
}

/** Newest first: current jobs, then by end date, then by start date. Undated entries stay last. */
export function sortNewestFirst<T extends { startDate?: string; endDate?: string }>(items: T[]): T[] {
  const key = (e: T): [number, number] => {
    const start = monthNumber(e.startDate) ?? -1;
    const end = monthNumber(e.endDate) ?? (start >= 0 ? Infinity : -1);
    return [end, start];
  };
  return items
    .map((item, i) => ({ item, i, k: key(item) }))
    .sort((a, b) => (a.k[0] === b.k[0] ? b.k[1] - a.k[1] : b.k[0] > a.k[0] ? 1 : -1) || a.i - b.i)
    .map((x) => x.item);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2021-03" (from <input type="month">) becomes "Mar 2021"; anything else is kept as typed. */
export function formatMonth(value: unknown): string {
  const text = typeof value === 'string' ? value.trim() : value === null || value === undefined ? '' : String(value).trim();
  const m = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(text);
  if (m) {
    const month = Number(m[2]);
    if (month >= 1 && month <= 12) return `${MONTHS[month - 1]} ${m[1]}`;
  }
  return text;
}

/** "Mar 2021 – Present", "Jan 2018 – Feb 2021" or '' when both dates are empty. */
export function formatDateRange(start: unknown, end: unknown): string {
  const s = formatMonth(start);
  const e = formatMonth(end);
  if (!s && !e) return '';
  return `${s}${s ? ' – ' : ''}${e || 'Present'}`;
}

/** Optional Gulf details as label/value pairs, only the ones that are filled in. */
export function personalDetails(data: Partial<CVData>): { label: string; value: string }[] {
  const pairs: [string, unknown][] = [
    ['Nationality', data.nationality],
    ['Visa status', data.visaStatus],
    ['Driving licence', data.drivingLicence],
    ['Notice period', data.noticePeriod],
  ];
  return pairs
    .map(([label, value]) => ({ label, value: typeof value === 'string' ? value.trim() : '' }))
    .filter((p) => p.value);
}

export const BULLET_PATTERN = /^\s*[-•*▪–]\s+/;

/** Splits a description into lines, marking the ones written as bullets ("- ", "• ", "* "). */
export function descriptionLines(value: unknown): { bullet: boolean; text: string }[] {
  const text = typeof value === 'string' ? value : '';
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => (BULLET_PATTERN.test(line) ? { bullet: true, text: line.replace(BULLET_PATTERN, '').trim() } : { bullet: false, text: line }))
    .filter((line) => line.text);
}
