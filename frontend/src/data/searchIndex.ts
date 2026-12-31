// Pages that are part of the app: services, free tools and case studies. Articles, templates, projects and
// community cases live in the database and come from GET /api/search.
// Loaded only when somebody searches: the full registries are too large for the first page.
import { careerTools } from './careerTools';
import { caseStudies } from './caseStudies';
import { pageMeta } from './pageMeta';
import { services } from './services';
import { allTools, toolPath } from './tools';

export type SearchType = 'service' | 'tool' | 'case-study' | 'page' | 'blog' | 'workflows' | 'projects' | 'community';

export interface SearchItem {
  type: SearchType;
  title: string;
  description: string;
  url: string;
  date?: string | null;
  solved?: boolean | null;
}

const entries: (SearchItem & { keywords: string })[] = [
  ...services.map((s) => ({ type: 'service' as const, title: s.name, description: s.summary, url: `/services/${s.slug}`, keywords: `${s.navLabel} ${s.keywords.join(' ')} ${(s.tools ?? []).join(' ')}` })),
  ...allTools.map((t) => ({ type: 'tool' as const, title: t.name, description: t.summary, url: toolPath(t), keywords: t.keywords.join(' ') })),
  ...careerTools.map((t) => ({ type: 'tool' as const, title: t.name, description: t.summary, url: `/resources/${t.slug}`, keywords: t.keywords.join(' ') })),
  ...caseStudies.map((c) => ({ type: 'case-study' as const, title: c.name, description: c.tagline, url: `/case-studies/${c.slug}`, keywords: `${c.industry} ${c.keywords.join(' ')} ${c.stack.join(' ')}` })),
  { type: 'page', title: 'About Naqash Thaheem', description: pageMeta.about.description, url: '/about', keywords: 'profile experience skills cv who' },
  { type: 'page', title: 'Contact', description: 'Send a message or book a consultation.', url: '/contact', keywords: 'email phone whatsapp call price cost quote hire book consultation' },
];

const plain = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
const wordsOf = (text: string) => plain(text).split(/[^\p{L}\p{N}#+]+/u).filter(Boolean);
const index = entries.map((item) => ({ item, title: wordsOf(item.title), keywords: wordsOf(item.keywords), description: wordsOf(item.description) }));

/** Every word must be the start of a word of the entry; matches in the name come first. */
export function searchPages(query: string, limit = 50): SearchItem[] {
  // "chatbots" also finds "chatbot"
  const words = wordsOf(query).slice(0, 6).map((w) => (/[^s]s$/.test(w) && w.length > 4 ? w.slice(0, -1) : w));
  if (!words.length) return [];
  const found: { item: SearchItem; score: number }[] = [];
  for (const { item, title, keywords, description } of index) {
    let score = 0;
    const complete = words.every((word) => {
      const points = title.includes(word) ? 12 : title.some((w) => w.startsWith(word)) ? 9 : keywords.includes(word) ? 4 : keywords.some((w) => w.startsWith(word)) ? 3 : description.some((w) => w.startsWith(word)) ? 1 : 0;
      score += points;
      return points > 0;
    });
    if (complete) found.push({ item, score: score + (title[0]?.startsWith(words[0]) ? 3 : 0) - (item.type === 'page' ? 6 : 0) });
  }
  return found.sort((a, b) => b.score - a.score || a.item.title.length - b.item.title.length).slice(0, limit).map(({ item }) => ({ type: item.type, title: item.title, description: item.description, url: item.url }));
}
