// The CV designs. All share one contract of {{placeholders}} (cv-render.ts), the same as admin-managed templates,
// and work without the server. Rules for a design:
// - text in pt, so 10 in the builder is 10 pt on paper; page margins come from the print settings, not from padding
// - logical properties (inline-start, not left), because an Arabic CV runs right to left
// - never white or pale text on the page itself: it prints as nothing
import { defaultCVStyle, type CVStyle } from './cv-style';

export const BUILTIN_TEMPLATE_ID = 'builtin-classic';

/** A CV template as returned by GET /api/cv-templates (admin-managed) or a built-in one. */
export interface CvTemplateRecord {
  id: string | number;
  name?: string;
  description?: string | null;
  category?: string | null;
  ats_score?: number | null;
  is_default?: boolean;
  thumbnail?: string | null;
  customizable_options?: string[] | null;
  html_content?: string | null;
  /** Colour and font the design starts with, until the person picks their own. */
  accent?: string;
  font?: string;
}

const BASE = `
  .cv-x { color: #1f2933; line-height: 1.42; padding: 28px; background: #fff; max-width: 100%; box-sizing: border-box; overflow-wrap: anywhere; text-align: start; }
  .cv-x * { box-sizing: border-box; }
  .cv-x p, .cv-x ul, .cv-x h3, .cv-x h4 { margin: 0; padding: 0; }
  .cv-x .cv-header { border-bottom: 2px solid {{primaryColor}}; padding-bottom: 12px; margin-bottom: 16px; display: flow-root; }
  .cv-x .cv-photo { float: inline-end; width: 84px; height: 84px; border-radius: 8px; object-fit: cover; margin-inline-start: 16px; }
  .cv-x .cv-name { font-size: 2.2em; line-height: 1.12; font-weight: 700; color: #111827; }
  .cv-x .cv-role { font-size: 1.2em; font-weight: 600; color: {{primaryColor}}; margin: 3px 0 7px; }
  .cv-x .cv-contact, .cv-x .cv-details { font-size: 0.95em; color: #4b5563; display: flex; flex-wrap: wrap; gap: 2px 16px; }
  .cv-x .cv-details { margin-top: 4px; }
  .cv-x .cv-contact span:empty, .cv-x .cv-contact span:has(> bdi:empty) { display: none; }
  .cv-x section { margin-bottom: 15px; }
  .cv-x section:last-child { margin-bottom: 0; }
  .cv-x h3 { font-size: 1.02em; line-height: 1.3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.07em; color: {{primaryColor}}; border-bottom: 1px solid #d5dbe1; padding-bottom: 3px; margin-bottom: 8px; }
  .cv-x h4 { font-size: 1.05em; line-height: 1.35; font-weight: 700; color: #111827; }
  .cv-x .experience-card, .cv-x .education-item, .cv-x .project-card, .cv-x .certificate-item, .cv-x .achievement-item, .cv-x .reference-item { margin-bottom: 10px; }
  .cv-x section > :last-child { margin-bottom: 0; }
  .cv-x .experience-header, .cv-x .education-header, .cv-x .project-header, .cv-x .certificate-header, .cv-x .achievement-header { display: flex; justify-content: space-between; align-items: baseline; gap: 0 12px; flex-wrap: wrap; }
  .cv-x .item-date { color: #5b6572; font-size: 0.93em; white-space: nowrap; }
  .cv-x .item-subtitle { color: #374151; }
  .cv-x .item-description { margin-top: 3px; white-space: pre-line; }
  .cv-x h3 + .item-description { margin-top: 0; }
  .cv-x .item-bullets { margin-top: 3px !important; padding: 0 !important; padding-inline-start: 1.25em !important; list-style: disc; }
  .cv-x .item-bullets li { margin: 1.5px 0; }
  .cv-x .item-bullets li::marker { color: {{primaryColor}}; }
  .cv-x .tech-tags, .cv-x .skill-tags { display: flex; flex-wrap: wrap; gap: 4px 6px; margin: 4px 0; }
  .cv-x .tech-tag, .cv-x .skill-tag { font-size: 0.92em; border: 1px solid #cfd6dd; border-radius: 4px; padding: 0 6px; }
  .cv-x .language-item, .cv-x .interest-item { display: inline-block; margin: 0; margin-inline-end: 18px; }
  .cv-x .language-name { font-weight: 600; }
  .cv-x .proficiency-level { color: #5b6572; margin-inline-start: 5px; }
  .cv-x .contact-info { display: flex; flex-wrap: wrap; gap: 0 14px; color: #4b5563; }
  .cv-x a { color: {{primaryColor}}; text-decoration: underline; }
  /* A job may continue on the next page, or a long one leaves half a page empty; its title stays with its first line */
  @media print { .cv-x .experience-card .item-subtitle { break-after: avoid; } .cv-x .education-item, .cv-x .project-card, .cv-x .certificate-item, .cv-x .achievement-item, .cv-x .reference-item { break-inside: avoid; } }`;

/** Last, so it wins over each design: on paper the margin comes from the print settings. */
const PAPER = `
  @media print { .cv-x { padding: 0; background: none; } }`;

const PHOTO = '{{#if profilePictureUrl}}<img class="cv-photo" src="{{profilePictureUrl}}" alt="">{{/if}}';
const TITLE = '<div class="cv-name">{{fullName}}</div><div class="cv-role">{{jobTitle}}</div>';
const CONTACT = '<div class="cv-contact"><span>{{email}}</span><span><bdi dir="ltr">{{phoneNumber}}</bdi></span><span>{{address}}</span>{{profileLinks}}</div>';
const DETAILS = '<div class="cv-details">{{personalDetails}}</div>';

const S = {
  summary: '<section id="summary"><h3>Profile</h3><p class="item-description">{{professionalSummary}}</p></section>',
  experience: '<section id="experience"><h3>Experience</h3>{{workExperience}}</section>',
  education: '<section id="education"><h3>Education</h3>{{education}}</section>',
  skills: '<section id="skills"><h3>Skills</h3><p class="item-description">{{skills}}</p></section>',
  skillTags: '<section id="skills"><h3>Skills</h3><div class="skill-tags">{{skillTags}}</div></section>',
  projects: '<section id="projects"><h3>Projects</h3>{{projects}}</section>',
  certificates: '<section id="certificates"><h3>Certifications</h3>{{certificates}}</section>',
  achievements: '<section id="achievements"><h3>Achievements</h3>{{achievements}}</section>',
  languages: '<section id="languages"><h3>Languages</h3>{{languages}}</section>',
  interests: '<section id="interests"><h3>Interests</h3>{{interests}}</section>',
  references: '<section id="references"><h3>References</h3>{{references}}</section>',
  custom: '<div data-section="custom">{{customSections}}</div>',
};

const HEADER = `<header class="cv-header">${PHOTO}${TITLE}${CONTACT}${DETAILS}</header>`;
const oneColumn = (skills: string = S.skills, header = HEADER) =>
  [header, S.summary, S.experience, S.education, skills, S.projects, S.certificates, S.achievements, S.languages, S.interests, S.references, S.custom].join('\n');
const twoColumns = `<div class="cv-cols"><aside class="cv-side">${PHOTO}${CONTACT}${DETAILS}${S.skillTags}${S.languages}${S.certificates}${S.interests}</aside>
<div class="cv-main"><header class="cv-header">${TITLE}</header>${S.summary}${S.experience}${S.education}${S.projects}${S.achievements}${S.references}${S.custom}</div></div>`;

interface Design {
  id: string;
  name: string;
  description: string;
  category: string;
  accent: string;
  font?: string;
  css: string;
  body?: string;
}

/** Each design has its own class, so its CSS can not touch another design on the same page. */
const design = ({ id, css, body = oneColumn(), ...rest }: Design): CvTemplateRecord & { html_content: string } => {
  const cls = `cv-${id.replace('builtin-', '')}`;
  return {
    id,
    ats_score: null,
    is_default: false,
    thumbnail: null,
    customizable_options: ['Accent colour', 'Font'],
    ...rest,
    html_content: `<div class="cv-template ${cls}" style="font-family: {{fontFamily}}; font-size: {{fontSize}}pt;">
<style>${(BASE + css + PAPER).replace(/\.cv-x\b/g, `.${cls}`)}
</style>
${body}
</div>`,
  };
};

/** On a phone screen the page is too narrow for side columns; the printed page and the gallery pictures are wider. */
const PHONE = '@media screen and (max-width: 600px)';

const COLUMNS = `
  .cv-x { padding: 0; }
  .cv-x .cv-cols { display: grid; grid-template-columns: minmax(0, 31fr) minmax(0, 69fr); min-height: 100%; }
  .cv-x .cv-main { padding: 28px 24px; }
  .cv-x .cv-side { padding: 28px 18px; }
  .cv-x .cv-photo { float: none; display: block; width: 116px; height: 116px; border-radius: 50%; margin: 0 auto 18px; }
  .cv-x .cv-side .cv-contact, .cv-x .cv-side .cv-details { flex-direction: column; gap: 4px; color: inherit; margin-bottom: 16px; }
  .cv-x .cv-side .certificate-header { display: block; }
  .cv-x .cv-side .language-item, .cv-x .cv-side .interest-item { display: flex; justify-content: space-between; gap: 8px; margin: 0 0 3px; }
  .cv-x .cv-side .skill-tags { flex-direction: column; gap: 3px; margin: 0; }
  .cv-x .cv-side .skill-tag { border: 0; padding: 0; font-size: 1em; }
  @media print { .cv-x .cv-main { padding: 0; padding-inline-start: 22px; } .cv-x .cv-side { padding: 16px 14px; } }
  ${PHONE} { .cv-x .cv-cols { display: flex; flex-direction: column; } .cv-x .cv-main { display: contents; } .cv-x .cv-main > * { margin-inline: 24px; } .cv-x .cv-main > .cv-header { order: -2; margin-top: 24px; } .cv-x .cv-side { order: -1; padding: 22px 24px; margin-bottom: 20px; } .cv-x .cv-side .skill-tags { flex-flow: row wrap; gap: 3px 16px; } .cv-x .cv-side .language-item { justify-content: flex-start; } }`;

export const builtinTemplate = design({
  id: BUILTIN_TEMPLATE_ID,
  name: 'Classic ATS',
  description: 'One column, clear headings, no decoration. The safest choice for online application forms.',
  category: 'One column',
  accent: '#1f3b57',
  css: '',
});

export const builtinTemplates: CvTemplateRecord[] = [
  builtinTemplate,
  design({
    id: 'builtin-modern',
    name: 'Modern Accent',
    description: 'A coloured name band and accent bars beside each heading. Still one column.',
    category: 'One column',
    accent: '#0f5a63',
    css: `
  .cv-x .cv-header { background: {{primaryColor}}; border: 0; border-radius: 8px; padding: 20px 22px; }
  .cv-x .cv-name, .cv-x .cv-role, .cv-x .cv-contact, .cv-x .cv-details { color: #fff; }
  .cv-x .cv-role { font-weight: 500; }
  .cv-x h3 { border-bottom: 0; border-inline-start: 4px solid {{primaryColor}}; padding: 0; padding-inline-start: 9px; }`,
  }),
  design({
    id: 'builtin-executive',
    name: 'Executive Centred',
    description: 'Centred header, serif type and thin rules, for senior and corporate roles.',
    category: 'One column',
    accent: '#3b2f2a',
    font: 'Georgia, serif',
    css: `
  .cv-x .cv-header { text-align: center; border-bottom: 3px double {{primaryColor}}; }
  .cv-x .cv-photo { float: none; display: block; margin: 0 auto 10px; border-radius: 50%; }
  .cv-x .cv-name { font-weight: 600; letter-spacing: 0.03em; }
  .cv-x .cv-role { font-weight: 400; font-style: italic; }
  .cv-x .cv-contact, .cv-x .cv-details { justify-content: center; }
  .cv-x h3 { text-align: center; letter-spacing: 0.14em; font-weight: 600; }
  .cv-x .item-subtitle { font-style: italic; }`,
  }),
  design({
    id: 'builtin-compact',
    name: 'Compact One-Page',
    description: 'Smaller spacing, so a longer CV fits on fewer pages.',
    category: 'One column',
    accent: '#26425a',
    css: `
  .cv-x { padding: 18px; line-height: 1.27; }
  .cv-x > header, .cv-x > section, .cv-x > div { font-size: 0.93em; }
  .cv-x .cv-photo { width: 58px; height: 58px; }
  .cv-x .cv-name { font-size: 1.75em; }
  .cv-x .cv-role { margin: 1px 0 3px; }
  .cv-x .cv-header { padding-bottom: 6px; margin-bottom: 9px; }
  .cv-x section { margin-bottom: 8px; }
  .cv-x h3 { margin-bottom: 4px; padding-bottom: 1px; }
  .cv-x .experience-card, .cv-x .education-item, .cv-x .project-card, .cv-x .certificate-item, .cv-x .achievement-item, .cv-x .reference-item { margin-bottom: 5px; }`,
  }),
  design({
    id: 'builtin-sidebar',
    name: 'Light Side Column',
    description: 'Photo, contact, skills and languages in a tinted side column; your story beside it.',
    category: 'Two columns',
    accent: '#17606b',
    css: `${COLUMNS}
  .cv-x .cv-side { background: color-mix(in srgb, {{primaryColor}} 9%, white); }
  @media print { .cv-x .cv-side { background: none; } .cv-x .cv-cols::before { content: ''; position: fixed; inset-block: 0; inset-inline-start: 0; width: 31%; background: color-mix(in srgb, {{primaryColor}} 9%, white); z-index: -1; } }`,
    body: twoColumns,
  }),
  design({
    id: 'builtin-dark-sidebar',
    name: 'Dark Side Column',
    description: 'The same two columns with a strong coloured side. For emailing or printing in colour.',
    category: 'Two columns',
    accent: '#1d3a4f',
    css: `${COLUMNS}
  .cv-x .cv-side { background: {{primaryColor}}; color: #fff; }
  .cv-x .cv-side h3, .cv-x .cv-side h4, .cv-x .cv-side a, .cv-x .cv-side .item-subtitle, .cv-x .cv-side .item-date, .cv-x .cv-side .proficiency-level { color: #fff; }
  .cv-x .cv-side h3 { border-color: rgba(255, 255, 255, 0.45); }
  @media print { .cv-x .cv-side { background: none; } .cv-x .cv-cols::before { content: ''; position: fixed; inset-block: 0; inset-inline-start: 0; width: 31%; background: {{primaryColor}}; z-index: -1; } }`,
    body: twoColumns,
  }),
  design({
    id: 'builtin-timeline',
    name: 'Timeline',
    description: 'Dates down the side with a line between your jobs, so your path is easy to follow.',
    category: 'One column',
    accent: '#8a3b1e',
    css: `
  .cv-x .experience-card, .cv-x .education-item, .cv-x .project-card, .cv-x .certificate-item, .cv-x .achievement-item { position: relative; margin: 0; padding-bottom: 11px; padding-inline-start: 12em; }
  .cv-x .item-date { position: absolute; inset-inline-start: 0; top: 0.1em; width: 11em; white-space: normal; }
  .cv-x .experience-card::before, .cv-x .education-item::before, .cv-x .project-card::before, .cv-x .certificate-item::before, .cv-x .achievement-item::before { content: ''; position: absolute; inset-inline-start: 10.8em; top: 0.42em; width: 7px; height: 7px; border-radius: 50%; background: {{primaryColor}}; }
  .cv-x .experience-card:not(:last-child)::after { content: ''; position: absolute; inset-inline-start: calc(10.8em + 3px); top: 1.35em; bottom: -0.2em; width: 1px; background: #cfd6dd; }
  .cv-x section > :last-child { padding-bottom: 0; }
  ${PHONE} {
    .cv-x .experience-card, .cv-x .education-item, .cv-x .project-card, .cv-x .certificate-item, .cv-x .achievement-item { padding-inline-start: 18px; }
    .cv-x .item-date { position: static; width: auto; }
    .cv-x .experience-card::before, .cv-x .education-item::before, .cv-x .project-card::before, .cv-x .certificate-item::before, .cv-x .achievement-item::before { inset-inline-start: 0; }
    .cv-x .experience-card:not(:last-child)::after { inset-inline-start: 3px; }
  }`,
  }),
  design({
    id: 'builtin-tech',
    name: 'Tech Stack',
    description: 'Skills and tools as tags, for developers, IT and data roles.',
    category: 'One column',
    accent: '#3a4a9f',
    css: `
  .cv-x .cv-header { border-bottom: 0; padding-bottom: 0; }
  .cv-x .cv-header::after { content: ''; display: block; clear: both; padding-top: 12px; border-bottom: 5px solid {{primaryColor}}; width: 72px; }
  .cv-x h3 { border-bottom: 0; text-transform: none; letter-spacing: 0; font-size: 1.25em; padding: 0; margin-bottom: 6px; }
  .cv-x .tech-tag, .cv-x .skill-tag { font-family: Consolas, Menlo, 'Courier New', monospace; background: color-mix(in srgb, {{primaryColor}} 8%, white); border-color: color-mix(in srgb, {{primaryColor}} 28%, white); color: #1f2933; }`,
    body: oneColumn(S.skillTags),
  }),
  design({
    id: 'builtin-minimal',
    name: 'Minimal Margin Heads',
    description: 'Headings in the margin, text beside them. Quiet and easy to scan.',
    category: 'One column',
    accent: '#374151',
    css: `
  .cv-x .cv-header { border-bottom: 0; margin-bottom: 14px; padding: 0; padding-inline-start: 24%; }
  .cv-x .cv-name { font-weight: 400; }
  .cv-x .cv-role { font-weight: 400; }
  .cv-x section { position: relative; border-top: 1px solid #d5dbe1; padding-top: 9px; margin-bottom: 12px; padding-inline-start: 24%; }
  .cv-x h3 { position: absolute; inset-inline-start: 0; top: 9px; width: 22%; border: 0; padding: 0; margin: 0; text-transform: none; letter-spacing: 0; font-size: 1.05em; }
  ${PHONE} { .cv-x .cv-header, .cv-x section { padding-inline-start: 0; } .cv-x h3 { position: static; width: auto; margin-bottom: 5px; } }`,
  }),
  design({
    id: 'builtin-gulf',
    name: 'Gulf Profile',
    description: 'Photo and a box for nationality, visa, licence and notice period, as many UAE employers ask.',
    category: 'One column',
    accent: '#7a1f3d',
    css: `
  .cv-x .cv-header { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0 20px; align-items: center; border-bottom: 0; padding-bottom: 0; }
  .cv-x .cv-photo { float: none; width: 104px; height: 128px; border-radius: 6px; margin: 0; }
  .cv-x .cv-head:first-child, .cv-x .cv-details { grid-column: 1 / -1; }
  .cv-x .cv-details { margin-top: 14px; border: 1px solid color-mix(in srgb, {{primaryColor}} 35%, white); border-radius: 6px; padding: 8px 14px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3px 20px; color: #1f2933; }
  .cv-x h3 { background: color-mix(in srgb, {{primaryColor}} 9%, white); border: 0; border-radius: 4px; padding: 4px 9px; }`,
    body: oneColumn(S.skills, `<header class="cv-header">${PHOTO}<div class="cv-head">${TITLE}${CONTACT}</div>${DETAILS}</header>`),
  }),
];

/**
 * The first eight admin templates hid text (white on white), named other companies and broke in print.
 * They are no longer offered; a CV saved with one opens in the design that comes closest.
 */
const REPLACED: Record<string, { name: string; by: string }> = {
  1: { name: 'Jobscan Executive', by: 'builtin-executive' },
  2: { name: 'Microsoft Professional', by: BUILTIN_TEMPLATE_ID },
  3: { name: 'Novoresume Modern', by: 'builtin-modern' },
  4: { name: 'Modern Advanced', by: 'builtin-modern' },
  5: { name: 'Left-Right Professional', by: 'builtin-dark-sidebar' },
  6: { name: 'Tech Professional', by: 'builtin-tech' },
  7: { name: 'Minimal Clean', by: 'builtin-minimal' },
  8: { name: 'Creative Portfolio', by: 'builtin-timeline' },
};

export const isReplacedTemplate = (t: CvTemplateRecord) => REPLACED[String(t.id)]?.name === t.name;

/** Finds a saved choice among the offered designs, also when it was one of the replaced ones. */
export const findTemplate = (id: string | null | undefined, offered: CvTemplateRecord[]): CvTemplateRecord | null =>
  offered.find((t) => String(t.id) === id) ?? builtinTemplates.find((t) => t.id === REPLACED[String(id)]?.by) ?? null;

const ownColours = new Set([defaultCVStyle.primaryColor, ...builtinTemplates.map((t) => t.accent)]);
const ownFonts = new Set([defaultCVStyle.fontFamily, ...builtinTemplates.map((t) => t.font)]);

/** The design's own colour and font, unless the person chose one that no design brings. */
export const styleFor = (template: CvTemplateRecord, style: CVStyle): CVStyle => ({
  ...style,
  templateName: template.name || String(template.id),
  primaryColor: (style.pickedColour ?? !ownColours.has(style.primaryColor)) ? style.primaryColor : template.accent ?? style.primaryColor,
  fontFamily: (style.pickedFont ?? !ownFonts.has(style.fontFamily)) ? style.fontFamily : template.font ?? defaultCVStyle.fontFamily,
});
