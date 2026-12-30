// Plain-text CV built from the data (not from the preview HTML), so it holds only the
// CV: one heading per section, separated contact details and "- " bullets.
import { arabicDate, arabicLabel, isArabicCv } from './cv-arabic';
import type { CVData } from './cv-form';
import { applyHiddenSections, customSections, descriptionLines, formatDateRange, formatMonth, normalizeLayout, personalDetails, profileLinks, SECTION_TITLES, type CvLayout, type SectionKey } from './cv-sections';

type Entry = Record<string, unknown>;

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : v === null || v === undefined ? '' : String(v).trim());
const filled = (items: unknown, keys: string[]): Entry[] =>
  (Array.isArray(items) ? items : []).filter((i): i is Entry => Boolean(i) && typeof i === 'object' && keys.some((k) => text((i as Entry)[k])));
const join = (parts: unknown[], separator = ' | ') => parts.map(text).filter(Boolean).join(separator);
const description = (value: unknown) => descriptionLines(value).map((l) => (l.bullet ? `- ${l.text}` : l.text));
const lines = (...parts: (string | string[])[]) => parts.flat().filter(Boolean).join('\n');

export function buildCvText(input: CVData, sections?: Partial<CvLayout> | null): string {
  const layout = normalizeLayout(sections);
  const data = applyHiddenSections(input, layout.hidden);
  const arabic = isArabicCv(data);
  const label = (value: string) => (arabic ? arabicLabel(value) : value);
  const date = (value: string) => (arabic ? arabicDate(value) : value);
  const list = (items: unknown, keys: string[], render: (e: Entry) => string) => filled(items, keys).map(render).join('\n\n');

  const bodies: Record<Exclude<SectionKey, 'custom'>, () => string> = {
    summary: () => lines(description(data.professionalSummary)),
    experience: () => list(data.workExperience, ['jobTitle', 'company', 'description'], (e) => lines(join([e.jobTitle, e.company], ', '), date(formatDateRange(e.startDate, e.endDate)), description(e.description))),
    education: () => list(data.education, ['degree', 'institution'], (e) => lines(join([e.degree, e.institution], ', '), date(formatMonth(e.graduationYear)))),
    skills: () => (Array.isArray(data.skills) ? join(data.skills as unknown[], ', ') : text(data.skills)),
    projects: () =>
      list(data.projects, ['name', 'description', 'technologies'], (p) =>
        lines(text(p.name), text(p.startDate) ? date(formatDateRange(p.startDate, p.endDate)) : '', text(p.technologies) ? `${label('Technologies')}: ${text(p.technologies)}` : '', description(p.description), text(p.url)),
      ),
    certificates: () =>
      list(data.certificates, ['name', 'issuer'], (c) => lines(join([join([c.name, c.issuer], ', '), date(formatMonth(c.date))]), text(c.credentialId) ? `${label('Credential ID')}: ${text(c.credentialId)}` : '', text(c.url))),
    achievements: () => list(data.achievements, ['title', 'description'], (a) => lines(join([a.title, date(formatMonth(a.date))]), description(a.description))),
    languages: () =>
      filled(data.languages, ['language'])
        .map((l) => `${text(l.language)}${text(l.proficiency) ? ` (${text(l.proficiency)})` : ''}`)
        .join(', '),
    interests: () =>
      (Array.isArray(data.interests) ? (data.interests as unknown[]) : [])
        .map((i) => (typeof i === 'string' ? i.trim() : text((i as Entry)?.items) ? join([(i as Entry).category, (i as Entry).items], ': ') : text((i as Entry)?.name)))
        .filter(Boolean)
        .join('\n'),
    references: () => list(data.references, ['name', 'company', 'email', 'phone'], (r) => lines(text(r.name), join([r.position ?? r.title, r.company ?? r.organization, r.email, r.phone]))),
  };

  const header = lines(
    text(data.fullName) || 'Your Name',
    text(data.jobTitle),
    join([data.email, data.phoneNumber, data.address, ...profileLinks(data)]),
    join(personalDetails(data).map((d) => `${label(d.label)}: ${d.value}`)),
  );
  const blocks = layout.order.flatMap((key) =>
    key === 'custom'
      ? customSections(data).map((s) => ({ title: s.title, body: lines(description(s.content)) }))
      : [{ title: label(SECTION_TITLES[key]), body: bodies[key]() }],
  );
  return `${[header, ...blocks.filter((b) => b.body).map((b) => `${b.title.toUpperCase()}\n${'-'.repeat(b.title.length)}\n${b.body}`)].join('\n\n')}\n`;
}
