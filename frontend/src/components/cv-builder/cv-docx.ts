// Builds an ATS-friendly Word (.docx) CV from the builder data: one column, real
// headings and plain paragraphs so applicant tracking systems can parse it.
import type { IParagraphOptions, IRunOptions, Paragraph as LibParagraphType } from 'docx';
import { arabicDate, arabicLabel, isArabicCv } from './cv-arabic';
import type { CVData } from './cv-form';
import { applyHiddenSections, customSections, descriptionLines, formatDateRange, formatMonth, normalizeLayout, personalDetails, profileLinks, SECTION_TITLES, type CvLayout, type SectionKey } from './cv-sections';

type Entry = Record<string, unknown>;

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : v === null || v === undefined ? '' : String(v).trim());
const filled = (items: unknown, keys: string[]): Entry[] =>
  (Array.isArray(items) ? items : []).filter((i): i is Entry => Boolean(i) && typeof i === 'object' && keys.some((k) => text((i as Entry)[k])));

// Page sizes and margins in twentieths of a point (twips).
const PAGE_SIZES: Record<string, { width: number; height: number }> = {
  a4: { width: 11906, height: 16838 },
  letter: { width: 12240, height: 15840 },
  legal: { width: 12240, height: 20160 },
};
const MARGINS: Record<string, number> = { narrow: 720, normal: 1080, wide: 1440 };

export async function buildCvDocx(
  data: CVData,
  accentColor = '#1d4ed8',
  layout: { pageSize?: string; margins?: string; sections?: Partial<CvLayout> | null } = {},
): Promise<Blob> {
  const sectionLayout = normalizeLayout(layout.sections);
  data = applyHiddenSections(data, sectionLayout.hidden);
  const page = PAGE_SIZES[(layout.pageSize || 'a4').toLowerCase()] ?? PAGE_SIZES.a4;
  const margin = MARGINS[layout.margins || 'normal'] ?? MARGINS.normal;
  const { Document, ExternalHyperlink, Packer, Paragraph: LibParagraph, TextRun: LibTextRun, HeadingLevel, BorderStyle, TabStopType } = await import('docx');
  // An Arabic CV runs right to left; words in Latin letters inside it keep their own direction.
  const arabic = isArabicCv(data);
  const label = (value: string) => (arabic ? arabicLabel(value) : value);
  const date = (value: string) => (arabic ? arabicDate(value) : value);
  class TextRun extends LibTextRun {
    constructor(options: IRunOptions) {
      super({ ...options, rightToLeft: arabic && /\p{Script=Arabic}/u.test(options.text ?? '') });
    }
  }
  class Paragraph extends LibParagraph {
    constructor(options: IParagraphOptions) {
      super({ ...options, bidirectional: arabic });
    }
  }
  const color = accentColor.replace('#', '').slice(0, 6) || '1D4ED8';
  const children: LibParagraphType[] = [];

  const heading = (title: string) =>
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 240, after: 80 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'D1D5DB', space: 2 } },
        children: [new TextRun({ text: title.toUpperCase(), bold: true, color, size: 22 })],
      }),
    );
  const itemLine = (title: string, right: string) =>
    new Paragraph({
      tabStops: [{ type: TabStopType.RIGHT, position: page.width - margin * 2 }],
      spacing: { before: 80 },
      children: [new TextRun({ text: title, bold: true }), ...(right ? [new TextRun({ text: `\t${right}`, color: '6B7280' })] : [])],
    });
  const plain = (value: string, opts: { italics?: boolean } = {}) => new Paragraph({ children: [new TextRun({ text: value, italics: opts.italics })] });
  const lines = (value: string) =>
    descriptionLines(value).forEach((l) => children.push(l.bullet ? new Paragraph({ children: [new TextRun({ text: l.text })], bullet: { level: 0 } }) : plain(l.text)));
  const link = (value: unknown) => {
    const url = text(value);
    if (/^https?:\/\//i.test(url)) children.push(new Paragraph({ children: [new ExternalHyperlink({ link: url, children: [new TextRun({ text: url, style: 'Hyperlink' })] })] }));
  };

  children.push(
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: text(data.fullName) || 'Your Name', bold: true, size: 40 })] }),
  );
  if (text(data.jobTitle)) children.push(new Paragraph({ children: [new TextRun({ text: text(data.jobTitle), color, size: 26 })] }));
  const contact = [data.email, data.phoneNumber, data.address, ...profileLinks(data)].map(text).filter(Boolean);
  // One run per item, so that a phone number keeps its order in a right-to-left line.
  const row = (items: string[]) => {
    if (items.length) children.push(new Paragraph({ spacing: { after: 120 }, children: items.flatMap((item, i) => [...(i ? [new TextRun({ text: '  |  ', color: '4B5563' })] : []), new TextRun({ text: item, color: '4B5563' })]) }));
  };
  row(contact);
  row(personalDetails(data).map((d) => `${label(d.label)}: ${d.value}`));

  const writers: Record<SectionKey, () => void> = {
    summary: () => {
      if (text(data.professionalSummary)) {
        heading(label(SECTION_TITLES.summary));
        lines(text(data.professionalSummary));
      }
    },
    experience: () => {
      const experience = filled(data.workExperience, ['jobTitle', 'company', 'description']);
      if (!experience.length) return;
      heading(label(SECTION_TITLES.experience));
      experience.forEach((e) => {
        children.push(itemLine([text(e.jobTitle), text(e.company)].filter(Boolean).join(', '), date(formatDateRange(e.startDate, e.endDate))));
        if (text(e.description)) lines(text(e.description));
      });
    },
    education: () => {
      const education = filled(data.education, ['degree', 'institution']);
      if (!education.length) return;
      heading(label(SECTION_TITLES.education));
      education.forEach((e) => children.push(itemLine([text(e.degree), text(e.institution)].filter(Boolean).join(', '), date(formatMonth(e.graduationYear)))));
    },
    skills: () => {
      const skills = Array.isArray(data.skills) ? (data.skills as unknown[]).map(text).filter(Boolean).join(', ') : text(data.skills);
      if (!skills) return;
      heading(label(SECTION_TITLES.skills));
      children.push(plain(skills));
    },
    projects: () => {
      const projects = filled(data.projects, ['name', 'description', 'technologies']);
      if (!projects.length) return;
      heading(label(SECTION_TITLES.projects));
      projects.forEach((p) => {
        children.push(itemLine(text(p.name), text(p.startDate) ? date(formatDateRange(p.startDate, p.endDate)) : ''));
        if (text(p.technologies)) children.push(plain(`${label('Technologies')}: ${text(p.technologies)}`, { italics: true }));
        if (text(p.description)) lines(text(p.description));
        link(p.url);
      });
    },
    certificates: () => {
      const certificates = filled(data.certificates, ['name', 'issuer']);
      if (!certificates.length) return;
      heading(label(SECTION_TITLES.certificates));
      certificates.forEach((c) => {
        children.push(itemLine([text(c.name), text(c.issuer)].filter(Boolean).join(', '), date(formatMonth(c.date))));
        if (text(c.credentialId)) children.push(plain(`${label('Credential ID')}: ${text(c.credentialId)}`));
        link(c.url);
      });
    },
    achievements: () => {
      const achievements = filled(data.achievements, ['title', 'description']);
      if (!achievements.length) return;
      heading(label(SECTION_TITLES.achievements));
      achievements.forEach((a) => {
        children.push(itemLine(text(a.title), date(formatMonth(a.date))));
        if (text(a.description)) lines(text(a.description));
      });
    },
    languages: () => {
      const languages = filled(data.languages, ['language']);
      if (!languages.length) return;
      heading(label(SECTION_TITLES.languages));
      children.push(plain(languages.map((l) => `${text(l.language)}${text(l.proficiency) ? ` (${text(l.proficiency)})` : ''}`).join(', ')));
    },
    interests: () => {
      const interests = (Array.isArray(data.interests) ? (data.interests as unknown[]) : [])
        .map((i) => (typeof i === 'string' ? i : text((i as Entry)?.items) ? `${text((i as Entry).category) ? `${text((i as Entry).category)}: ` : ''}${text((i as Entry).items)}` : text((i as Entry)?.name)))
        .filter(Boolean);
      if (!interests.length) return;
      heading(label(SECTION_TITLES.interests));
      interests.forEach((i) => children.push(plain(i)));
    },
    references: () => {
      const references = filled(data.references, ['name', 'company', 'email', 'phone']);
      if (!references.length) return;
      heading(label(SECTION_TITLES.references));
      references.forEach((r) => {
        children.push(itemLine(text(r.name), ''));
        const detail = [r.position ?? r.title, r.company ?? r.organization, r.email, r.phone].map(text).filter(Boolean).join(' | ');
        if (detail) children.push(plain(detail));
      });
    },
    custom: () => {
      customSections(data).forEach((s) => {
        heading(s.title);
        lines(s.content);
      });
    },
  };
  sectionLayout.order.forEach((key) => writers[key]());

  const doc = new Document({
    creator: text(data.fullName) || 'CV Builder',
    title: `${text(data.fullName) || 'CV'} - CV`,
    styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
    sections: [
      {
        properties: {
          page: {
            size: page,
            margin: { top: margin, bottom: margin, left: margin, right: margin },
          },
        },
        children,
      },
    ],
  });
  return Packer.toBlob(doc);
}
