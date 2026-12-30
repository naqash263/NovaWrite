// An Arabic CV reads right to left, with Arabic headings and months. Applied to the finished CV,
// so every design gets it without its own Arabic version.
import type { CVData } from './cv-form';

const HEADINGS: Record<string, string> = {
  Profile: 'الملف الشخصي',
  Experience: 'الخبرة العملية',
  Education: 'التعليم',
  Skills: 'المهارات',
  Projects: 'المشاريع',
  Certifications: 'الشهادات',
  Achievements: 'الإنجازات',
  Languages: 'اللغات',
  Interests: 'الاهتمامات',
  References: 'المراجع',
};
const LABELS: Record<string, string> = { Nationality: 'الجنسية', 'Visa status': 'حالة التأشيرة', 'Driving licence': 'رخصة القيادة', 'Notice period': 'فترة الإشعار', Technologies: 'التقنيات', 'Credential ID': 'رقم الشهادة' };
const MONTHS: Record<string, string> = { Jan: 'يناير', Feb: 'فبراير', Mar: 'مارس', Apr: 'أبريل', May: 'مايو', Jun: 'يونيو', Jul: 'يوليو', Aug: 'أغسطس', Sep: 'سبتمبر', Oct: 'أكتوبر', Nov: 'نوفمبر', Dec: 'ديسمبر' };

const count = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0;

/** More Arabic than Latin letters in the name, title, summary and jobs. */
export function isArabicCv(data: Partial<CVData>): boolean {
  const jobs = Array.isArray(data.workExperience) ? data.workExperience : [];
  const text = [data.fullName, data.jobTitle, data.professionalSummary, ...jobs.flatMap((j) => [j?.jobTitle, j?.description])].filter(Boolean).join(' ');
  return count(text, /\p{Script=Arabic}/gu) > count(text, /\p{Script=Latin}/gu);
}

/** A section heading or label of the builder in Arabic; the visitor's own headings stay as they are. */
export const arabicLabel = (label: string) => HEADINGS[label] ?? LABELS[label] ?? label;

/** "Mar 2021 – Present" with Arabic months. */
export const arabicDate = (date: string) =>
  date.replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, (m) => MONTHS[m]).replace(/\bPresent\b/, 'حتى الآن');

export function makeArabic(doc: Document): void {
  const root = doc.querySelector('.cv-template');
  root?.setAttribute('dir', 'rtl');
  root?.setAttribute('lang', 'ar');
  doc.querySelectorAll('h2, h3').forEach((h) => {
    const arabic = HEADINGS[h.textContent?.trim() ?? ''];
    if (arabic) h.textContent = arabic;
  });
  doc.querySelectorAll('.item-date').forEach((el) => {
    el.textContent = arabicDate(el.textContent ?? '');
  });
  doc.querySelectorAll('.cv-detail').forEach((el) => {
    const [label, ...value] = (el.textContent ?? '').split(': ');
    if (LABELS[label]) el.textContent = `${LABELS[label]}: ${value.join(': ')}`;
  });
}
