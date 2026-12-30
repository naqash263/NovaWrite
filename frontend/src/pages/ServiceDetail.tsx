import { Link, useParams } from 'react-router-dom';
import { useSEO } from '../utils/seo';
import { getService, servicePictures, services } from '../data/services';
import { caseStudies, getCaseStudy } from '../data/caseStudies';
import { serviceTools } from '../data/siteLinks';
import { serviceSchema, breadcrumbSchema, faqSchema } from '../utils/schema';
import NotFound from './NotFound';
import { RecordedChat, TryAssistant } from '../components/site/Assistant';
import { chatExamples } from '../data/assistantExample';
import { Fold, Picture } from '../components/site/visual';
import {
  Section,
  SectionHeading,
  PageHero,
  CheckList,
  FlowSteps,
  Tags,
  FaqList,
  CtaBand,
  CaseStudyCard,
  ArrowRight,
  Container,
  LinkCards,
} from '../components/site/ui';

export default function ServiceDetail() {
  const { slug } = useParams();
  const service = getService(slug);
  if (!service) return <NotFound />;
  return <ServicePage key={service.slug} slug={service.slug} />;
}

function ServicePage({ slug }: { slug: string }) {
  const service = getService(slug)!;
  const shown = service.references?.map((ref) => ref.caseStudy) ?? [];
  const related = caseStudies.filter((c) => c.services.includes(service.slug) && !shown.includes(c.slug)).slice(0, 3);
  const others = services.filter((s) => s.slug !== service.slug);

  useSEO({
    title: service.seoTitle,
    description: service.seoDescription,
    url: `/services/${service.slug}`,
    keywords: service.keywords,
    jsonLd: [
      serviceSchema(service),
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Services', path: '/services' },
        { name: service.name, path: `/services/${service.slug}` },
      ]),
      faqSchema(service.faqs),
    ],
  });

  return (
    <div className="bg-white text-slate-900">
      <PageHero
        title={service.h1}
        lead={service.lead}
        picture={servicePictures[service.slug]}
        breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }, { name: service.name }]}
      >
        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
          <Link
            to={`/contact?topic=${encodeURIComponent(service.name)}&source=${encodeURIComponent(`service:${service.slug}`)}`}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-signal px-6 py-3.5 font-semibold text-slate-950 transition-colors hover:bg-white"
          >
            Discuss your project <ArrowRight />
          </Link>
          <Link
            to="/case-studies"
            className="py-2 font-semibold text-white underline sm:px-2 decoration-white/40 underline-offset-4 hover:decoration-white"
          >
            See case studies
          </Link>
        </div>
      </PageHero>

      {/* Short answer: what this is and who it is for */}
      <section aria-labelledby="answer-heading" className="bg-blue-50">
        <Container className="grid items-center gap-8 py-12 sm:py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
          <Picture name={`service-${service.slug}`} className="rise rounded-2xl" />
          <div>
            <h2 id="answer-heading" className="font-display text-2xl font-semibold text-slate-900">
              In short
            </h2>
            <p data-testid="service-answer" className="mt-3 max-w-[60ch] text-lg leading-relaxed text-slate-800">
              {service.answer}
            </p>
          </div>
        </Container>
      </section>

      {service.slug === 'ai-agents-chatbots' && <TryAssistant />}

      {service.references && (
        <Section labelledBy="references-heading">
          <SectionHeading id="references-heading" title="Apps and sites you can try" />
          <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2" data-testid="service-references">
            {service.references.map((ref) => {
              const study = getCaseStudy(ref.caseStudy);
              if (!study) return null;
              return (
                <li key={ref.caseStudy}>
                  <img src={study.cover} alt="" width={800} height={450} loading="lazy" decoding="async" className="rise aspect-video w-full rounded-xl object-cover" />
                  <h3 className="mt-4 font-display text-2xl font-semibold text-slate-900">{study.name}</h3>
                  <p className="font-medium text-blue-700">{ref.platform}</p>
                  <p className="mt-2 max-w-[56ch] text-slate-600">{ref.text}</p>
                  <p className="mt-3 flex flex-wrap gap-x-6 gap-y-2 font-semibold">
                    <a href={ref.link.href} target="_blank" rel="noopener" className="text-blue-700 underline decoration-blue-300 underline-offset-4 hover:decoration-blue-700">
                      {ref.link.label}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                    <Link to={`/case-studies/${ref.caseStudy}`} className="text-blue-700 underline decoration-blue-300 underline-offset-4 hover:decoration-blue-700">
                      {study.name} case study
                    </Link>
                  </p>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Container className="py-6 sm:py-10">
        {service.sections.map((section, index) => {
          const id = `section-${index}`;
          const hasDetail = Boolean(section.steps || section.list || section.cards);
          const chat = section.chat && chatExamples[section.chat];
          const wide = Boolean(section.cards && section.cards.length > 4);
          return (
            <section key={section.heading} aria-labelledby={id} className="border-t border-slate-200 py-12 first:border-t-0">
              <div className={wide ? '' : 'grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]'}>
                <div className={wide ? 'mb-8 max-w-[65ch]' : ''}>
                  <h2 id={id} className="font-display text-2xl font-semibold leading-tight text-slate-900 [text-wrap:balance] sm:text-3xl">
                    {section.heading}
                  </h2>
                  {section.intro && hasDetail && <p className="mt-3 text-lg leading-relaxed text-slate-600">{section.intro}</p>}
                  {chat && section.list && (
                    <div className="mt-6">
                      <CheckList items={section.list.slice(0, 3)} columns={1} />
                      <Fold label={`Show ${section.list.length - 3} more`}>
                        <CheckList items={section.list.slice(3)} columns={1} />
                      </Fold>
                    </div>
                  )}
                </div>
                <div className="space-y-6">
                  {chat && <RecordedChat example={chat} />}
                  {section.intro && !hasDetail && <p className="max-w-[65ch] text-lg leading-relaxed text-slate-700">{section.intro}</p>}
                  {section.steps && <FlowSteps steps={section.steps} />}
                  {section.list && !chat && (
                    <div>
                      <CheckList items={section.list.length > 8 ? section.list.slice(0, 6) : section.list} columns={2} />
                      {section.list.length > 8 && (
                        <Fold label={`Show ${section.list.length - 6} more`}>
                          <CheckList items={section.list.slice(6)} columns={2} />
                        </Fold>
                      )}
                    </div>
                  )}
                  {section.note && <p className="max-w-[65ch] border-l-4 border-signal pl-4 text-slate-800">{section.note}</p>}
                  {section.cards && (
                    <dl className={`grid gap-x-10 gap-y-8 sm:grid-cols-2 ${wide ? 'lg:grid-cols-4' : section.cards.length === 3 ? 'lg:grid-cols-3' : ''}`}>
                      {section.cards.map((card) => (
                        <div key={card.title}>
                          <dt>
                            <h3 className="font-display text-lg font-semibold text-slate-900">{card.title}</h3>
                          </dt>
                          <dd className="mt-1.5 text-slate-600">
                            {card.text}
                            {card.examples && (
                              <ul className="mt-3 space-y-1 text-slate-500">
                                {card.examples.map((ex) => (
                                  <li key={ex}>&ldquo;{ex}&rdquo;</li>
                                ))}
                              </ul>
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              </div>
            </section>
          );
        })}
        {service.tools && (
          <section aria-labelledby="tools-heading" className="grid gap-x-12 gap-y-6 border-t border-slate-200 py-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
            <h2 id="tools-heading" className="font-display text-2xl font-semibold text-slate-900 sm:text-3xl">
              Tools and technologies
            </h2>
            <Tags items={service.tools} label="Tools and technologies" />
          </section>
        )}
      </Container>

      {related.length > 0 && (
        <Section tone="muted" labelledBy="related-heading">
          <SectionHeading id="related-heading" title="Related case studies" />
          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((study) => (
              <CaseStudyCard key={study.slug} study={study} />
            ))}
          </div>
        </Section>
      )}

      {service.articles && (
        <Section labelledBy="articles-heading">
          <SectionHeading id="articles-heading" title="Read before you decide" />
          <LinkCards links={service.articles} wide />
        </Section>
      )}

      {serviceTools[service.slug] && (
        <Section labelledBy="free-tools-heading">
          <SectionHeading id="free-tools-heading" title="Try these while you are here" />
          <LinkCards links={[...serviceTools[service.slug], { to: '/resources', label: 'All free tools' }]} />
        </Section>
      )}

      <Section tone="muted" labelledBy="faq-heading">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <SectionHeading id="faq-heading" title={`${service.name}: common questions`} />
          <FaqList faqs={service.faqs} />
        </div>
      </Section>

      <CtaBand />

      <nav aria-label="Other services" className="border-t border-slate-200 bg-white py-12">
        <Container>
          <p className="mb-4 font-display text-xl font-semibold text-slate-900">Other services</p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {others.map((s) => (
              <li key={s.slug}>
                <Link
                  to={`/services/${s.slug}`}
                  className="flex items-center gap-3 overflow-hidden rounded-xl border border-slate-200 pr-4 text-sm font-medium text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
                >
                  <span className="w-24 flex-none">
                    <Picture name={`service-${s.slug}`} />
                  </span>
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </nav>
    </div>
  );
}
