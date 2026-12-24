import { useSEO } from '../utils/seo';
import { pageMeta } from '../data/pageMeta';
import { services } from '../data/services';
import { businessSchema, breadcrumbSchema, itemListSchema } from '../utils/schema';
import { art } from '../components/site/visualData';
import { Section, SectionHeading, PageHero, ServiceDirectory, CtaBand, FlowSteps } from '../components/site/ui';

export default function Services() {
  useSEO({
    title: pageMeta.services.title,
    description: pageMeta.services.description,
    url: pageMeta.services.path,
    keywords: pageMeta.services.keywords,
    jsonLd: [
      businessSchema(services),
      itemListSchema(
        'Services',
        services.map((s) => ({ name: s.name, path: `/services/${s.slug}` })),
      ),
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Services', path: '/services' },
      ]),
    ],
  });

  return (
    <div className="bg-white text-slate-900">
      <PageHero
        title="Services: build it, grow it, run it"
        picture={art('service-web-development')}
        pictureOnPhone
        lead="Websites, apps, AI, marketing and testing. One person plans the work and checks it before you see it."
        breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Services' }]}
      />

      <Section labelledBy="services-heading">
        <h2 id="services-heading" className="sr-only">
          All services
        </h2>
        <ServiceDirectory />
      </Section>

      <Section tone="muted" labelledBy="combined-heading">
        <SectionHeading
          id="combined-heading"
          title="How the services fit together"
          intro="Most projects start in one place and need the others later. A common path looks like this:"
        />
        <FlowSteps steps={['Plan the project', 'Build the website or app', 'Test it', 'Launch', 'Bring in visitors', 'Automate the follow-up', 'Report and improve']} />
      </Section>

      <CtaBand />
    </div>
  );
}
