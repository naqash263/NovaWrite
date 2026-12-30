// What the assistant on /services/ai-agents-chatbots may say: the approved text of this website, nothing else.
// scripts/assistant-knowledge.mjs writes it to backend/resources/assistant/knowledge.json;
// e2e/assistant.spec.ts fails when that file is older than the pages.
import { caseStudies } from './caseStudies';
import { profile } from './profile';
import { services } from './services';

export function assistantKnowledge() {
  const pages = [
    { path: '/contact', label: 'Contact' },
    { path: '/case-studies', label: 'Case studies' },
    { path: '/resources', label: 'Free tools' },
    { path: '/about', label: 'About Naqash' },
    ...services.map((s) => ({ path: `/services/${s.slug}`, label: s.name })),
  ];
  const text = [
    `# About\nThis is the website of ${profile.name}. ${profile.valueProposition}\nBased in the United Arab Emirates, works with clients there and remotely.`,
    `Contact: the form at /contact, email ${profile.email}, or WhatsApp ${profile.whatsapp}. Naqash replies personally with questions and a sensible first step.`,
    'Prices: there is no price list. Every project gets a fixed quote after a short discovery. Free tools at /resources cost nothing.',
    ...services.map((s) =>
      [
        `# Service: ${s.name} (page /services/${s.slug})`,
        s.answer,
        ...(s.slug === 'ai-agents-chatbots' ? s.sections.map((x) => `${x.heading}: ${[x.intro, ...(x.cards ?? []).map((c) => `${c.title}: ${c.text}`), ...(x.list ?? []), ...(x.steps ?? [])].filter(Boolean).join(' | ')}`) : []),
        ...s.faqs.map((f) => `Q: ${f.question}\nA: ${f.answer}`),
      ].join('\n'),
    ),
    `# Case studies (page /case-studies)\n${caseStudies.map((c) => `${c.name}: ${c.tagline}`).join('\n')}`,
  ].join('\n\n');
  return { pages, text };
}
