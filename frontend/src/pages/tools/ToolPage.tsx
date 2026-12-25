import { Suspense, useRef, type MouseEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSEO } from '../../utils/seo';
import { toolAppSchema, howToSchema, faqSchema, breadcrumbSchema } from '../../utils/schema';
import { getTool, getToolBySlug, hubs, toolPath, type ToolContent, type ToolHub } from '../../data/tools';
import { profile } from '../../data/profile';
import { toolComponents } from './toolComponents';
import ToolSidebar from './ToolSidebar';
import NotFound from '../NotFound';
import AdPlacement from '../../components/AdPlacement';
import ApiKeyBanner from '../../components/ApiKeyBanner';
import ApiKeyManager from '../../components/ApiKeyManager';
import { CheckList, FaqList } from '../../components/site/ui';
import { HowToSteps, RelatedTools, ToolHeading, ToolHero, ToolNote } from '../../components/site/ToolParts';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import ToolServiceCta from '../../components/site/ToolServiceCta';
import { trackEvent } from '../../utils/analytics';

const processingCopy: Record<ToolContent['processing'], { label: string; text: string }> = {
  browser: { label: 'Runs in your browser', text: 'Your data is processed locally on your device and is never uploaded to our servers.' },
  server: { label: 'Uses live reference data', text: 'Only public reference data (such as exchange rates) is downloaded. The values you enter stay in your browser.' },
  upload: {
    label: 'Uploads your file',
    text: 'Your file is uploaded to our server for conversion and the result is stored there so you can download it. Avoid uploading confidential documents.',
  },
  ai: { label: 'AI-powered', text: 'Your text is sent to an AI model to generate the result. It is not stored or used for training by this site.' },
};

/** The converters come without a card of their own; the other tools bring one or more. */
const toolCard: Partial<Record<ToolHub, string>> = { 'conversion-tools': 'min-w-0 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6 lg:p-8' };

export default function ToolPage({ hub }: { hub: ToolHub }) {
  const { slug } = useParams();
  const tool = getTool(hub, slug);
  if (!tool || !toolComponents[`${hub}/${tool.slug}`]) return <NotFound />;
  return <ToolPageContent key={tool.slug} tool={tool} />;
}

function ToolPageContent({ tool }: { tool: ToolContent }) {
  const hub = hubs[tool.hub];
  const path = toolPath(tool);
  const Tool = toolComponents[`${tool.hub}/${tool.slug}`];
  const related = tool.related.map((s) => getToolBySlug(s)).filter((t): t is ToolContent => Boolean(t));
  const processing = processingCopy[tool.processing];
  const reviewed = new Date(`${tool.reviewed}T00:00:00Z`);
  const usageTracked = useRef(false);

  // One tool_use event per visit, on the first button press inside the tool (e.g. Format, Convert, Copy).
  const trackFirstUse = (event: MouseEvent<HTMLElement>) => {
    if (usageTracked.current) return;
    const button = (event.target as HTMLElement).closest('button');
    if (!button) return;
    usageTracked.current = true;
    trackEvent('tool_use', {
      tool_slug: tool.slug,
      tool_hub: tool.hub,
      action: (button.getAttribute('aria-label') || button.textContent || '').trim().slice(0, 40),
    });
  };

  useSEO({
    title: tool.seoTitle,
    description: tool.seoDescription,
    url: path,
    keywords: tool.keywords,
    jsonLd: [
      toolAppSchema(tool, path),
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Resources', path: '/resources' },
        { name: hub.name, path: `/resources/${tool.hub}` },
        { name: tool.name, path },
      ]),
      ...(tool.howTo.length ? [howToSchema(tool, path)] : []),
      ...(tool.faqs.length ? [faqSchema(tool.faqs)] : []),
    ],
  });

  return (
    <div className="bg-blue-50/60 text-slate-900">
      <ToolHero
        icon={tool.icon}
        title={tool.name}
        answer={tool.answer || tool.summary}
        badges={['Free', 'No signup', processing.label]}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Resources', path: '/resources' },
          { name: hub.name, path: `/resources/${tool.hub}` },
          { name: tool.name },
        ]}
      />

      <div className="mx-auto -mt-14 grid w-full max-w-[1280px] gap-6 px-3 pb-16 sm:px-6 sm:pb-24 lg:grid-cols-[250px_minmax(0,1fr)] lg:px-8">
        <aside className="order-2 lg:order-1">
          <ToolSidebar hub={tool.hub} />
        </aside>

        <div className="order-1 min-w-0 lg:order-2">
          {tool.processing === 'ai' && (
            <div className="mb-4 space-y-4">
              <ApiKeyBanner />
              <div className="rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200">
                <ApiKeyManager />
              </div>
            </div>
          )}
          <section aria-label={`${tool.name} tool`} data-testid="tool-root" className={toolCard[tool.hub] ?? 'min-w-0'} onClickCapture={trackFirstUse}>
            <ErrorBoundary
              fallback={
                <div role="alert" data-testid="tool-error" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900">
                  <p className="font-semibold">This tool failed to load.</p>
                  <p className="mt-1 text-sm">Please refresh the page. If the problem continues, contact us so we can fix it.</p>
                </div>
              }
            >
              <Suspense
                fallback={
                  <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white" role="status">
                    <span className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" aria-hidden="true" />
                    <span className="sr-only">Loading {tool.name}…</span>
                  </div>
                }
              >
                <Tool />
              </Suspense>
            </ErrorBoundary>
          </section>
          {/* Below the tool, and well clear of its own buttons (accidental-click policy) */}
          <AdPlacement position="content-top" className="mt-10" />

          <div className="mt-12 space-y-14 px-2 sm:px-0">
            {tool.howTo.length > 0 && <HowToSteps name={tool.name} steps={tool.howTo} />}

            <ToolServiceCta category={tool.category} toolSlug={tool.slug} toolName={tool.name} />

            {(tool.features.length > 0 || tool.comparison.advantages.length > 0) && (
              <section aria-labelledby="features-heading" className="rounded-2xl bg-white p-6 ring-1 ring-slate-200 sm:p-8">
                <ToolHeading id="features-heading">Features</ToolHeading>
                {tool.features.length > 0 && <CheckList items={tool.features} />}
                {tool.comparison.advantages.length > 0 && (
                  <>
                    <h3 className="mt-8 text-lg font-semibold">Why use this {tool.name.toLowerCase()}</h3>
                    <ul className="mt-3 list-disc space-y-1.5 pl-5 text-slate-700">
                      {tool.comparison.advantages.map((a) => (
                        <li key={a}>{a}</li>
                      ))}
                    </ul>
                  </>
                )}
              </section>
            )}

            <AdPlacement position="content-middle" />

            {tool.faqs.length > 0 && (
              <section aria-labelledby="faq-heading">
                <ToolHeading id="faq-heading">{tool.name} FAQ</ToolHeading>
                <FaqList faqs={tool.faqs} />
              </section>
            )}

            {related.length > 0 && <RelatedTools title="Related tools" tools={related.map((r) => ({ to: toolPath(r), icon: r.icon, name: r.name, summary: r.summary }))} />}

            <AdPlacement position="content-bottom" />

            <ToolNote privacy={processing.text}>
              Built and reviewed by{' '}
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
    </div>
  );
}
