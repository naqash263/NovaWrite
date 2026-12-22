// The builder's steps: names for the step bar, which are optional, and which already have content.
import type { CVData } from './cv-form';

export interface CvStep {
  step: number;
  name: string;
  optional?: boolean;
}

export const CV_STEPS: CvStep[] = [
  { step: 1, name: 'Contact' },
  { step: 2, name: 'Summary' },
  { step: 3, name: 'Experience' },
  { step: 4, name: 'Education' },
  { step: 5, name: 'Skills' },
  { step: 6, name: 'Languages', optional: true },
  { step: 7, name: 'References', optional: true },
  { step: 8, name: 'Extras', optional: true },
  { step: 9, name: 'Design' },
  { step: 10, name: 'Download' },
];

const has = (v: unknown) => Boolean(String(v ?? '').trim());
const any = (items: unknown, keys: string[]) => Array.isArray(items) && items.some((i) => i && typeof i === 'object' && keys.some((k) => has((i as Record<string, unknown>)[k])));

/** Steps 1-8 that contain something the person typed (default rows and drop-down values do not count). */
export function filledSteps(data: CVData): Set<number> {
  const filled = new Set<number>();
  const mark = (step: number, value: boolean) => value && filled.add(step);
  mark(1, [data.fullName, data.jobTitle, data.email, data.phoneNumber, data.address].some(has));
  mark(2, has(data.professionalSummary));
  mark(3, any(data.workExperience, ['jobTitle', 'company', 'description']));
  mark(4, any(data.education, ['degree', 'institution']));
  mark(5, has(data.skills) || any(data.projects, ['name', 'description', 'technologies']));
  mark(6, any(data.languages, ['language']) || any(data.interests, ['items']));
  mark(7, any(data.references, ['name', 'company', 'email', 'phone']));
  mark(8, any(data.certificates, ['name', 'issuer']) || any(data.achievements, ['title', 'description']) || any(data.customSections, ['title', 'content']));
  return filled;
}
