// Internal links shared by the menus, footer, home page, services, case studies and blog,
// and by scripts/prerender.mjs so crawlers see the same links as visitors.
// Paths are written out so the menus do not load the full tool registry;
// e2e/internal-links.spec.ts checks every one against it.
import { caseStudies, type CaseStudy } from './caseStudies';

export interface SiteLink {
  to: string;
  label: string;
}

const utility = (slug: string, label: string): SiteLink => ({ to: `/resources/utility-tools/${slug}`, label });
const conversion = (slug: string, label: string): SiteLink => ({ to: `/resources/conversion-tools/${slug}`, label });
const ai = (slug: string, label: string): SiteLink => ({ to: `/resources/ai-tools/${slug}`, label });
const career = (slug: string, label: string): SiteLink => ({ to: `/resources/${slug}`, label });

export const toolGroups: { title: string; links: SiteLink[] }[] = [
  {
    title: 'UAE calculators',
    links: [
      utility('uae-gratuity-calculator', 'Gratuity Calculator'),
      utility('uae-leave-salary-calculator', 'Leave Salary Calculator'),
      utility('uae-overtime-calculator', 'Overtime Calculator'),
      utility('uae-vat-calculator', 'VAT Calculator'),
    ],
  },
  {
    title: 'CV & career',
    links: [
      career('cv-builder', 'CV Builder'),
      career('cover-letter-generator', 'Cover Letter Generator'),
      career('interview-prep', 'Interview Prep'),
      career('linkedin-optimizer', 'LinkedIn Optimizer'),
    ],
  },
  {
    title: 'PDF & images',
    links: [
      utility('pdf-merger', 'PDF Merger'),
      utility('pdf-compressor', 'PDF Compressor'),
      utility('image-compressor', 'Image Compressor'),
      utility('qr-code-generator', 'QR Code Generator'),
    ],
  },
  {
    title: 'Developer',
    links: [
      utility('json-formatter', 'JSON Formatter'),
      utility('cron-expression-generator', 'Cron Generator'),
      utility('curl-to-n8n-converter', 'cURL to n8n Converter'),
      utility('jwt-decoder', 'JWT Decoder'),
    ],
  },
  {
    title: 'Converters',
    links: [
      conversion('currency-converter', 'Currency Converter'),
      conversion('percentage-calculator', 'Percentage Calculator'),
      conversion('time-zone-converter', 'Time Zone Converter'),
      conversion('bmi-calculator', 'BMI Calculator'),
    ],
  },
  {
    title: 'AI writing',
    links: [
      ai('text-summarizer', 'Text Summarizer'),
      ai('grammar-checker', 'Grammar Checker'),
      ai('article-rewriter', 'Article Rewriter'),
      ai('language-translator', 'Language Translator'),
    ],
  },
];

export const toolHubLinks: SiteLink[] = [
  { to: '/resources', label: 'All free tools' },
  { to: '/resources/utility-tools', label: 'Utility tools' },
  { to: '/resources/conversion-tools', label: 'Converters & calculators' },
  { to: '/resources/ai-tools', label: 'AI tools' },
];

/** Footer and blog: one or two well-used tools from every group. */
export const popularTools: SiteLink[] = [
  utility('uae-gratuity-calculator', 'UAE Gratuity Calculator'),
  utility('uae-overtime-calculator', 'UAE Overtime Calculator'),
  utility('uae-vat-calculator', 'UAE VAT Calculator'),
  career('cv-builder', 'CV Builder'),
  utility('pdf-merger', 'PDF Merger'),
  utility('json-formatter', 'JSON Formatter'),
  utility('cron-expression-generator', 'Cron Generator'),
];

/** Free tools that fit what each service page is about. */
export const serviceTools: Record<string, SiteLink[]> = {
  'web-development': [
    utility('html-formatter', 'HTML Formatter'),
    utility('css-formatter', 'CSS Formatter'),
    utility('color-picker', 'Color Picker'),
    utility('webp-converter', 'WebP Converter'),
  ],
  'app-development': [
    utility('image-resizer', 'Image Resizer'),
    utility('json-formatter', 'JSON Formatter'),
    utility('qr-code-generator', 'QR Code Generator'),
    conversion('color-converter', 'Color Converter'),
  ],
  'digital-marketing': [
    ai('grammar-checker', 'Grammar Checker'),
    utility('qr-code-generator', 'QR Code Generator'),
    utility('image-resizer', 'Image Resizer'),
    conversion('percentage-calculator', 'Percentage Calculator'),
  ],
  'technical-project-management': [
    conversion('date-calculator', 'Date Calculator'),
    conversion('time-zone-converter', 'Time Zone Converter'),
    utility('document-converter', 'Document Converter'),
    utility('excel-csv-converter', 'Excel CSV Converter'),
  ],
  'ai-agents-chatbots': [
    utility('token-counter', 'Token Counter'),
    ai('language-translator', 'Language Translator'),
    ai('text-summarizer', 'Text Summarizer'),
    utility('json-formatter', 'JSON Formatter'),
  ],
  'ai-search-optimization': [
    ai('keyword-extractor', 'Keyword Extractor'),
    utility('html-formatter', 'HTML Formatter'),
    utility('json-formatter', 'JSON Formatter'),
    utility('word-counter', 'Word Counter'),
  ],
  'ai-automation': [
    utility('curl-to-n8n-converter', 'cURL to n8n Converter'),
    utility('cron-expression-generator', 'Cron Expression Generator'),
    utility('token-counter', 'Token Counter'),
    utility('json-formatter', 'JSON Formatter'),
  ],
  'seo-organic-growth': [
    ai('keyword-extractor', 'Keyword Extractor'),
    utility('word-counter', 'Word Counter'),
    utility('image-compressor', 'Image Compressor'),
    utility('webp-converter', 'WebP Converter'),
  ],
  'crm-business-systems': [
    utility('excel-csv-converter', 'Excel CSV Converter'),
    utility('uae-vat-calculator', 'UAE VAT Calculator'),
    utility('uae-leave-salary-calculator', 'UAE Leave Salary Calculator'),
    utility('qr-code-generator', 'QR Code Generator'),
  ],
  'qa-test-automation': [
    utility('json-formatter', 'JSON Formatter'),
    utility('regex-tester', 'Regex Tester'),
    utility('jwt-decoder', 'JWT Decoder'),
    utility('uuid-generator', 'UUID Generator'),
  ],
  'saas-product-development': [
    utility('jwt-decoder', 'JWT Decoder'),
    utility('sql-formatter', 'SQL Formatter'),
    utility('hash-generator', 'Hash Generator'),
    utility('base64-encoder', 'Base64 Encoder'),
  ],
};

/** Case studies that share the most services with this one. */
export function relatedCaseStudies(study: CaseStudy, count = 3): CaseStudy[] {
  const shared = (other: CaseStudy) => other.services.filter((s) => study.services.includes(s)).length;
  const start = caseStudies.indexOf(study);
  // Start from the next project so that equal matches are spread over the whole portfolio
  const others = [...caseStudies.slice(start + 1), ...caseStudies.slice(0, start)];
  return others
    .map((other, order) => ({ other, order, score: shared(other) }))
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, count)
    .map((entry) => entry.other);
}

/** Tools for the services a case study demonstrates, without repeats. */
export function caseStudyTools(study: CaseStudy, count = 4): SiteLink[] {
  const lists = study.services.map((s) => serviceTools[s] ?? []);
  const picked = new Map<string, SiteLink>();
  for (let i = 0; i < 4; i += 1) {
    for (const list of lists) if (list[i] && !picked.has(list[i].to)) picked.set(list[i].to, list[i]);
  }
  return [...picked.values()].slice(0, count);
}
