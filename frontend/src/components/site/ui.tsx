// Shared building blocks for the marketing pages (Home, About, Services, Case Studies).
// Uses arbitrary max-width values on purpose: index.css overrides .max-w-7xl & co.
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { serviceGroups, services, type Service } from '../../data/services';
import type { CaseStudy } from '../../data/caseStudies';

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1200px] px-5 sm:px-6 lg:px-8 ${className}`}>{children}</div>;
}

export function Section({
  children,
  className = '',
  tone = 'white',
  id,
  labelledBy,
}: {
  children: ReactNode;
  className?: string;
  tone?: 'white' | 'muted' | 'dark';
  id?: string;
  labelledBy?: string;
}) {
  const tones = {
    white: 'bg-white',
    muted: 'bg-blue-50/60',
    dark: 'bg-slate-950 text-white',
  };
  return (
    <section id={id} aria-labelledby={labelledBy} className={`py-16 sm:py-24 ${tones[tone]} ${className}`}>
      <Container>{children}</Container>
    </section>
  );
}

export function Eyebrow({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <p className={`mb-3 text-base font-medium ${dark ? 'text-sky-300' : 'text-blue-700'}`}>
      {children}
    </p>
  );
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  intro,
  dark = false,
  align = 'left',
}: {
  id?: string;
  eyebrow?: string;
  title: string;
  intro?: string;
  dark?: boolean;
  align?: 'left' | 'center';
}) {
  return (
    <div className={`mb-10 max-w-3xl ${align === 'center' ? 'mx-auto text-center' : ''}`}>
      {eyebrow && <Eyebrow dark={dark}>{eyebrow}</Eyebrow>}
      <h2 id={id} className={`title-lg ${dark ? 'text-white' : 'text-slate-900'}`}>
        {title}
      </h2>
      {intro && <p className={`mt-4 text-lg leading-relaxed ${dark ? 'text-slate-300' : 'text-slate-600'}`}>{intro}</p>}
    </div>
  );
}

const iconPaths: Record<Service['icon'], string> = {
  web: 'M3 6a2 2 0 012-2h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6zM3 9h18M6.5 6.5h.01M9.5 6.5h.01',
  app: 'M8 2.75h8A1.75 1.75 0 0117.75 4.5v15A1.75 1.75 0 0116 21.25H8a1.75 1.75 0 01-1.75-1.75v-15A1.75 1.75 0 018 2.75zM10.5 18.5h3',
  agent: 'M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.4-4 8-9 8a9.9 9.9 0 01-4.3-.95L3 20l1.4-3.7A7.4 7.4 0 013 12c0-4.4 4-8 9-8s9 3.6 9 8z',
  aisearch: 'M10.5 4a6.5 6.5 0 104.1 11.55L20 21M17.5 2.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z',
  marketing: 'M3 10v4a1 1 0 001 1h3l8 4V5L7 9H4a1 1 0 00-1 1zM18.5 9a4 4 0 010 6',
  pm: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
  ai: 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
  seo: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7',
  crm: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
  qa: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
  saas: 'M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z',
};

export function ServiceIcon({ icon, className = 'h-6 w-6' }: { icon: Service['icon']; className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d={iconPaths[icon]} />
    </svg>
  );
}

export function ArrowRight({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={`arrow ${className}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
    </svg>
  );
}

function ServiceRow({ service }: { service: Service }) {
  return (
    <Link
      to={`/services/${service.slug}`}
      data-testid="service-card"
      className="group flex items-start gap-4 border-t border-slate-200 py-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:gap-6"
    >
      <ServiceIcon icon={service.icon} className="mt-1 h-6 w-6 flex-none text-blue-700" />
      <span className="flex-1">
        <span className="block font-display text-xl font-semibold text-slate-900 group-hover:text-blue-700 sm:text-2xl">{service.name}</span>
        <span className="mt-1.5 block max-w-[62ch] text-slate-600">{service.summary}</span>
      </span>
      <ArrowRight className="mt-2 h-5 w-5 flex-none text-slate-400 transition-transform motion-safe:group-hover:translate-x-1 group-hover:text-blue-700" />
    </Link>
  );
}

/** Every service, grouped by what the client wants done. */
export function ServiceDirectory({ headingLevel: Heading = 'h3' }: { headingLevel?: 'h2' | 'h3' }) {
  return (
    <div className="space-y-12">
      {serviceGroups.map((group) => (
        <div key={group.id} className="grid gap-4 lg:grid-cols-[260px_1fr] lg:gap-12">
          <div>
            <Heading className="font-display text-2xl font-semibold text-slate-900">{group.title}</Heading>
            <p className="mt-1 text-slate-600">{group.text}</p>
          </div>
          <div className="border-b border-slate-200">
            {services
              .filter((s) => s.group === group.id)
              .map((service) => (
                <ServiceRow key={service.slug} service={service} />
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Client work without public screenshots gets a small drawing of what goes in, what happens and what comes out. */
const drawnCovers: Record<string, [Service['icon'], Service['icon'], Service['icon']]> = {
  'villas-olimpia-ai-booking-automation': ['agent', 'ai', 'pm'],
  'recruitment-one-ai-talent-matching': ['crm', 'aisearch', 'qa'],
  'ai-proposal-factory': ['saas', 'ai', 'pm'],
  'ai-event-management-operating-system': ['marketing', 'pm', 'crm'],
  'website-issue-lead-generation-system': ['web', 'seo', 'agent'],
  'lead-generation-operating-system': ['seo', 'crm', 'marketing'],
  'smart-tuition': ['app', 'crm', 'qa'],
};

export function CaseStudyCard({ study }: { study: CaseStudy }) {
  return (
    <Link
      to={`/case-studies/${study.slug}`}
      data-testid="case-study-card"
      className="group block focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-4"
    >
      <span className="rise block overflow-hidden rounded-xl bg-blue-50">
        {study.cover ? (
          <img
            src={study.cover}
            alt=""
            width={800}
            height={450}
            loading="lazy"
            decoding="async"
            className="aspect-video w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
          />
        ) : (
          <span aria-hidden="true" className="relative flex aspect-video items-center justify-center gap-[7%] bg-blue-800 text-white">
            <span className="absolute inset-x-[18%] top-1/2 border-t-2 border-dashed border-white/30" />
            {(drawnCovers[study.slug] ?? (['web', 'ai', 'qa'] as const)).map((icon, i) => (
              <span key={icon} className={`relative grid aspect-square w-[21%] place-items-center rounded-2xl ${i === 1 ? 'scale-125 bg-signal text-slate-950' : 'bg-blue-900 text-white'}`}>
                <ServiceIcon icon={icon} className="h-1/2 w-1/2" />
              </span>
            ))}
          </span>
        )}
      </span>
      <h3 className="mt-4 font-display text-xl font-semibold text-slate-900 group-hover:text-blue-700">{study.name}</h3>
      <p className="mt-1 text-slate-600">{study.tagline}</p>
      <p className="mt-2 text-sm text-slate-500">
        {study.cover ? `${study.industry} · ` : ''}
        {study.stack.slice(0, 3).join(', ')}
      </p>
    </Link>
  );
}

/** Compact grid of internal links. */
export function LinkCards({ links }: { links: { to: string; label: string }[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {links.map((l) => (
        <li key={l.to}>
          <Link
            to={l.to}
            className="flex h-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
          >
            {l.label} <ArrowRight className="h-4 w-4 flex-none" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Renders a "A → B → C" process as an ordered, wrapping flow. */
export function FlowSteps({ steps, dark = false }: { steps: string[]; dark?: boolean }) {
  return (
    <ol className="flex flex-wrap items-center gap-2" data-testid="flow-steps">
      {steps.map((step, i) => (
        <li key={step} className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium ${dark ? 'bg-white/10 text-slate-100' : 'bg-blue-50 text-slate-800'}`}
          >
            <span className={`font-mono text-[11px] ${dark ? 'text-sky-300' : 'text-blue-700'}`}>{String(i + 1).padStart(2, '0')}</span>
            {step}
          </span>
          {i < steps.length - 1 && (
            <svg className={`h-4 w-4 flex-none ${dark ? 'text-slate-500' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          )}
        </li>
      ))}
    </ol>
  );
}

export function CheckList({ items, columns = 2 }: { items: string[]; columns?: 1 | 2 | 3 }) {
  const cols = { 1: '', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3' }[columns];
  return (
    <ul className={`grid gap-x-8 gap-y-2.5 ${cols}`}>
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5 text-slate-700">
          <svg className="mt-1 h-4 w-4 flex-none text-blue-700" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function Tags({ items, label }: { items: string[]; label: string }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label={label}>
      {items.map((item) => (
        <li key={item} className="rounded-md bg-blue-50 px-3 py-1 text-sm text-slate-700">
          {item}
        </li>
      ))}
    </ul>
  );
}

export function Breadcrumbs({ items, tone = 'dark' }: { items: { name: string; path?: string }[]; tone?: 'dark' | 'light' }) {
  const styles =
    tone === 'dark'
      ? { list: 'text-slate-400', link: 'hover:text-white', current: 'text-slate-200' }
      : { list: 'text-slate-500', link: 'hover:text-slate-900', current: 'text-slate-900' };
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className={`flex flex-wrap items-center gap-1.5 text-sm ${styles.list}`}>
        {items.map((item, i) => (
          <li key={item.name} className="flex items-center gap-1.5">
            {item.path ? (
              <Link to={item.path} className={styles.link}>
                {item.name}
              </Link>
            ) : (
              <span aria-current="page" className={styles.current}>
                {item.name}
              </span>
            )}
            {i < items.length - 1 && <span aria-hidden="true">/</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHero({
  eyebrow,
  title,
  lead,
  breadcrumbs,
  picture,
  children,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  /** Decorative product picture beside the title on wide screens. */
  picture?: string;
  breadcrumbs?: { name: string; path?: string }[];
  children?: ReactNode;
}) {
  return (
    <header className="hero-light overflow-hidden pb-14 pt-10 text-white sm:pb-20 sm:pt-14">
      <Container className={picture ? 'lg:grid lg:grid-cols-[1.25fr_1fr] lg:items-center lg:gap-16' : ''}>
        <div>
          {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
          {eyebrow && <Eyebrow dark>{eyebrow}</Eyebrow>}
          <h1 className="title-xl settle max-w-[18ch] sm:max-w-[22ch]">{title}</h1>
          {lead && <p className="settle mt-6 max-w-[62ch] text-lg leading-relaxed text-slate-300 sm:text-xl">{lead}</p>}
          {children}
        </div>
        {picture && (
          <div className="hidden [perspective:1400px] lg:block" aria-hidden="true">
            <img
              src={picture}
              alt=""
              width={1200}
              height={675}
              loading="lazy"
              decoding="async"
              className="settle-fade w-[118%] max-w-none rounded-xl shadow-2xl ring-1 ring-white/15 [transform:rotateY(-18deg)_rotateX(5deg)]"
            />
          </div>
        )}
      </Container>
    </header>
  );
}

export function CtaBand({
  title = 'Tell me what you want to build or fix',
  text = 'A website, an app, more enquiries, or a process that takes too many hands. Describe it in a few lines and I will reply with questions and a sensible first step.',
}: {
  title?: string;
  text?: string;
}) {
  return (
    <section aria-labelledby="cta-heading" className="bg-blue-700 text-white">
      <Container className="grid gap-8 py-16 sm:py-20 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <h2 id="cta-heading" className="title-lg max-w-[20ch]">
            {title}
          </h2>
          <p className="mt-4 max-w-[58ch] text-lg leading-relaxed text-blue-100">{text}</p>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Link
            to="/contact"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-signal px-6 py-3.5 font-semibold text-slate-950 transition-colors hover:bg-white"
          >
            Discuss your idea <ArrowRight />
          </Link>
          <Link to="/case-studies" className="py-2 font-semibold text-white underline sm:px-2 decoration-white/40 underline-offset-4 hover:decoration-white">
            See my work
          </Link>
        </div>
      </Container>
    </section>
  );
}

export function FaqList({ faqs }: { faqs: { question: string; answer: string }[] }) {
  return (
    <div className="divide-y divide-slate-200 border-y border-slate-200">
      {faqs.map((faq) => (
        <details key={faq.question} className="faq group py-5 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4">
            <h3 className="text-lg font-semibold text-slate-900">{faq.question}</h3>
            <span className="mt-0.5 flex-none text-slate-400 transition group-open:rotate-45" aria-hidden="true">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </span>
          </summary>
          <p className="mt-3 max-w-[70ch] leading-relaxed text-slate-600">{faq.answer}</p>
        </details>
      ))}
    </div>
  );
}
