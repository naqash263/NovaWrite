import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useSEO } from '../../utils/seo';
import { breadcrumbSchema, faqSchema, PERSON_ID } from '../../utils/schema';
import { SITE_URL, profile } from '../../data/profile';
import { careerTools, getCareerTool } from '../../data/careerTools';
import { FaqList } from '../site/ui';
import { HowToSteps, RelatedTools, ToolHeading, ToolHero, ToolNote } from '../site/ToolParts';
import ApiKeyManager from '../ApiKeyManager';
import AdPlacement from '../AdPlacement';

const privacyCopy = {
  ai: 'The details you enter are sent to this site’s AI service only to generate your result. Avoid entering sensitive personal data such as ID numbers or your home address.',
  mixed:
    'Your CV is autosaved in your own browser so you can return to it. Editing and exports happen on your device; only the optional AI upload and tailoring features send data to the server.',
} as const;

/**
 * Page shell for the career tools at /resources/{slug}: owns the single H1, the
 * answer-first intro, SEO + JSON-LD (WebApplication, BreadcrumbList, HowTo, FAQPage),
 * the visible how-to, FAQ, related tools and the reviewer line.
 */
export default function CareerToolLayout({ slug, children }: { slug: string; children: ReactNode }) {
  const tool = getCareerTool(slug);
  const path = `/resources/${tool.slug}`;
  const url = `${SITE_URL}${path}`;
  const related = tool.related.map((s) => careerTools.find((t) => t.slug === s)).filter((t): t is (typeof careerTools)[number] => Boolean(t));
  const reviewed = new Date(`${tool.reviewed}T00:00:00Z`);

  useSEO({
    title: tool.seoTitle,
    description: tool.seoDescription,
    url: path,
    keywords: tool.keywords,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        '@id': `${url}#app`,
        name: tool.h1,
        url,
        description: tool.seoDescription,
        abstract: tool.answer,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Any (runs in a web browser)',
        browserRequirements: 'Requires JavaScript',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        featureList: tool.features,
        keywords: tool.keywords.join(', '),
        dateModified: tool.reviewed,
        author: { '@id': PERSON_ID, '@type': 'Person', name: profile.name, url: `${SITE_URL}/about` },
        publisher: { '@id': PERSON_ID },
        inLanguage: 'en',
      },
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Resources', path: '/resources' },
        { name: tool.name, path },
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: `How to use the ${tool.h1}`,
        description: tool.summary,
        step: tool.howTo.map((text, i) => ({
          '@type': 'HowToStep',
          position: i + 1,
          name: text.split(/[.:,]/)[0].slice(0, 80),
          text,
          url: `${url}#how-to-step-${i + 1}`,
        })),
      },
      faqSchema(tool.faqs),
    ],
  });

  return (
    <div className="bg-blue-50/60 text-slate-900">
      <ToolHero
        icon={tool.icon}
        title={tool.h1}
        answer={tool.answer}
        badges={['Free', 'No signup', tool.processing === 'ai' ? 'AI-powered' : 'Autosaves in your browser']}
        breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Resources', path: '/resources' }, { name: tool.name }]}
      />

      <div className="mx-auto -mt-14 w-full max-w-[1280px] px-3 pb-16 sm:px-6 sm:pb-24 lg:px-8">
        <div className="mb-4 rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200">
          <ApiKeyManager />
        </div>

        <section aria-label={`${tool.h1} tool`} data-testid="tool-root" className="min-w-0">
          {children}
        </section>

        {/* No ad between the tool and its buttons. The CV builder places this one itself. */}
        {slug !== 'cv-builder' && <AdPlacement position="content-bottom" className="mt-10" />}

        <div className="mt-14 space-y-14 px-2 sm:px-0">
          <HowToSteps name={tool.h1} steps={tool.howTo} />

          <AdPlacement position="content-middle" />

          <section aria-labelledby="faq-heading">
            <ToolHeading id="faq-heading">{tool.name} FAQ</ToolHeading>
            <FaqList faqs={tool.faqs} />
          </section>

          <RelatedTools title="Related career tools" tools={related.map((r) => ({ to: `/resources/${r.slug}`, icon: r.icon, name: r.name, summary: r.summary }))} />

          {slug === 'cv-builder' && <AdPlacement position="content-top" />}

          <ToolNote privacy={privacyCopy[tool.processing]}>
            Reviewed by{' '}
            <Link to="/about" className="font-medium text-blue-700 hover:text-blue-800">
              {profile.name}
            </Link>
            , {profile.title}. Last reviewed{' '}
            <time dateTime={tool.reviewed}>
              {reviewed.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}
            </time>
            .
          </ToolNote>
        </div>
      </div>
    </div>
  );
}
