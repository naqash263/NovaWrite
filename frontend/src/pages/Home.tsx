import { useEffect, useState } from 'react';
import { FileText, House, MessageCircle, UserSearch } from 'lucide-react';
import { Link } from 'react-router-dom';
import apiClient from '../api/axios';
import { PostCard } from '../components/PostCard';
import { useSEO } from '../utils/seo';
import { pageMeta } from '../data/pageMeta';
import { useHomeSettings } from '../hooks/useHomeSettings';
import { aiExamples, problemsSolved, faqs } from '../data/profile';
import { aboutFacts, homeAbout } from '../data/about';
import { getService, services } from '../data/services';
import { getCaseStudy, homeCaseStudies } from '../data/caseStudies';
import { toolGroups } from '../data/siteLinks';
import { personSchema, websiteSchema, businessSchema, faqSchema } from '../utils/schema';
import {
  Section,
  SectionHeading,
  CaseStudyCard,
  FaqList,
  CtaBand,
  ArrowRight,
  ServiceIcon,
} from '../components/site/ui';
import { ServicePanels } from '../components/site/ServicePanels';
import { Portrait } from '../components/site/Portrait';
import WhatsAppLink, { WhatsAppIcon } from '../components/site/WhatsAppLink';
import { ProjectPhases } from '../components/site/ProjectPhases';
import { HomeHero } from '../components/site/HomeHero';
import { useProductStage } from '../components/site/stage/useProductStage';

interface Post {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  featured_image?: string;
  published_at: string;
  category: { id: number; name: string };
  user: { name: string };
}

// One icon per item of aiExamples in data/profile.ts
const aiIcons = [MessageCircle, House, UserSearch, FileText];
const aboutScreens = [
  ['zakifi-budgets', 'Zakifi monthly budget'],
  ['zakifi-family', 'Zakifi family budget with approvals'],
  ['zakifi-zakat', 'Zakifi zakat estimate'],
];

export default function Home() {
  const stage = useProductStage();
  const [posts, setPosts] = useState<Post[]>([]);
  const { getSettingValue, getBooleanSetting } = useHomeSettings();

  useSEO({
    title: pageMeta.home.title,
    description: pageMeta.home.description,
    url: pageMeta.home.path,
    keywords: pageMeta.home.keywords,
    jsonLd: [personSchema(), websiteSchema(), businessSchema(services), faqSchema(faqs)],
  });

  useEffect(() => {
    let active = true;
    apiClient
      .get('/posts?per_page=3')
      .then((response) => {
        if (active) setPosts(response.data?.data || []);
      })
      .catch(() => {
        /* Blog is optional on the landing page */
      });
    return () => {
      active = false;
    };
  }, []);

  const notificationTone: Record<string, string> = {
    success: 'bg-emerald-700',
    warning: 'bg-amber-600',
    error: 'bg-red-700',
  };

  return (
    <div className="bg-white text-slate-900">
      {getBooleanSetting('notification_enabled', false) && (
        <div role="status" className={`${notificationTone[getSettingValue('notification_type', 'info')] || 'bg-blue-700'} px-4 py-3 text-center text-sm font-medium text-white`}>
          {getSettingValue('notification_message', '')}
        </div>
      )}

      <HomeHero stage={stage} />

      {/* Problems: the visitor finds their own words first, and one tap leads to the answer */}
      <Section tone="muted" labelledBy="problems-heading" className="!py-14 sm:!py-20">
        <SectionHeading id="problems-heading" title="Sound familiar?" intro="Choose the sentence that fits, and see how I can help." />
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {problemsSolved.map((p) => (
            <li key={p.service}>
              <Link
                to={`/services/${p.service}`}
                data-testid="problem-card"
                className="group flex h-full items-start gap-4 rounded-2xl bg-white p-5 ring-1 ring-slate-200 transition-shadow hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:p-6"
              >
                <ServiceIcon icon={getService(p.service)!.icon} className="h-7 w-7 flex-none text-blue-700" />
                <span>
                  <span className="block font-display text-lg font-semibold leading-snug text-slate-900">&ldquo;{p.text}&rdquo;</span>
                  <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700">
                    {p.answer} <ArrowRight />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {/* Services */}
      <Section labelledBy="expertise-heading">
        <SectionHeading
          id="expertise-heading"
          title="What I can do for you"
          intro="Hire me for one of these, or for the whole path from first idea to a tested launch and steady enquiries."
        />
        <ServicePanels />
      </Section>

      {/* Featured case studies */}
      <Section tone="muted" labelledBy="projects-heading">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <SectionHeading
            id="projects-heading"
            title="Work you can look at"
            intro="Live products in restaurant tech, family finance, children’s learning and AI, plus client work in hospitality and recruitment."
          />
          <Link to="/case-studies" className="mb-10 inline-flex flex-none items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800">
            All case studies <ArrowRight />
          </Link>
        </div>
        <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2 sm:gap-y-12 lg:grid-cols-3">
          {homeCaseStudies.map((study) => (
            <CaseStudyCard key={study.slug} study={study} compact />
          ))}
        </div>
      </Section>

      {/* About teaser */}
      <Section labelledBy="about-heading">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-16">
          <figure className="rise">
            <div className="flex items-end justify-center gap-[4%] overflow-hidden rounded-2xl bg-blue-700 px-[8%] pt-8 sm:pt-12">
              {aboutScreens.map(([name, alt], i) => (
                <img key={name} src={`/images/case-studies/${name}.webp`} alt={alt} width={540} height={1169} loading="lazy" decoding="async" className={`aspect-[540/900] w-[31%] rounded-t-[1.1rem] border-4 border-b-0 border-slate-950 object-cover object-top shadow-2xl ${i === 1 ? '' : 'translate-y-[12%]'}`} />
              ))}
            </div>
            <figcaption className="mt-3 text-sm text-slate-600">
              <Link to="/case-studies/zakifi-muslim-family-budget-app" className="font-semibold text-blue-700 underline decoration-blue-700/30 underline-offset-4 hover:decoration-blue-700">
                Zakifi
              </Link>
              , my own budget and zakat app, with example data.
            </figcaption>
          </figure>
          <div>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
              <Portrait lazy sizes="(min-width: 640px) 176px, 128px" className="w-32 flex-none rounded-2xl sm:w-44" />
              <h2 id="about-heading" className="title-lg text-slate-900">
                {homeAbout.title}
              </h2>
            </div>
            <p className="mt-4 text-lg leading-relaxed text-slate-700">
              {homeAbout.text}
            </p>
            <dl className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
              {aboutFacts.map(([number, text]) => (
                <div key={number} className="grid grid-cols-[8.5rem_1fr] items-baseline gap-x-4 py-3.5">
                  <dt className="font-display text-xl font-semibold text-blue-700">{number}</dt>
                  <dd className="text-slate-700">{text}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
              <Link to="/about" className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-3.5 font-semibold text-white transition-colors hover:bg-slate-950">
                About me and my work <ArrowRight />
              </Link>
              <WhatsAppLink place="home-about" className="inline-flex items-center justify-center gap-2 py-2 font-semibold text-blue-700 hover:text-blue-800 sm:px-2">
                <WhatsAppIcon className="h-5 w-5" /> Ask on WhatsApp
              </WhatsAppLink>
            </div>
          </div>
        </div>
      </Section>

      {/* AI */}
      <Section tone="dark" labelledBy="ai-heading">
        <div className="max-w-[60ch]">
          <h2 id="ai-heading" className="title-lg">
            AI that does a job, not a demo
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-slate-300">
            I add AI where it saves time or answers customers, connect it to the systems you already use, and test what it says before your customers see it.
          </p>
        </div>
        <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {aiExamples.map((example, i) => {
            const Icon = aiIcons[i];
            return (
              <li key={example.title} className="rise grid grid-cols-[3.25rem_1fr] gap-x-4 sm:block">
                <span className="grid h-[3.25rem] w-[3.25rem] place-items-center rounded-2xl bg-signal text-slate-950 sm:mb-5 sm:h-16 sm:w-16">
                  <Icon className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-xl font-semibold">{example.title}</h3>
                  <p className="mt-2 text-slate-300">{example.text}</p>
                  <Link to={`/case-studies/${example.caseStudy}`} className="mt-3 inline-block font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">
                    {getCaseStudy(example.caseStudy)?.name} case study
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-12 flex flex-col gap-4 sm:flex-row sm:items-center">
          <Link to="/services/ai-agents-chatbots" className="inline-flex items-center justify-center gap-2 rounded-lg bg-signal px-6 py-3.5 font-semibold text-slate-950 transition-colors hover:bg-white">
            AI agents and chatbots <ArrowRight />
          </Link>
          <Link to="/services/ai-search-optimization" className="py-2 font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white sm:px-2">
            Get found in AI answers
          </Link>
        </div>
      </Section>

      {/* Free tools */}
      <Section tone="muted" labelledBy="tools-heading">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <SectionHeading
            id="tools-heading"
            title="Tools you can use right now"
            intro="UAE salary and VAT calculators, a CV builder, PDF and image tools, converters and developer utilities. Free, with no sign-up."
          />
          <Link to="/resources" className="mb-10 inline-flex flex-none items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800">
            All free tools <ArrowRight />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 lg:grid-cols-6">
          {toolGroups.map((group) => (
            <div key={group.title}>
              <h3 className="font-display text-lg font-semibold text-slate-900">{group.title}</h3>
              <ul className="mt-3 space-y-1">
                {group.links.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="inline-block py-1 text-blue-700 hover:text-blue-800 hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      {/* Process */}
      <Section tone="dark" labelledBy="process-heading">
        <SectionHeading id="process-heading" dark title="How a project runs" intro="Nine steps in three parts, scaled to the size of the project. At the end of each part you hold something you can use." />
        <ProjectPhases />
      </Section>

      {/* Latest insights */}
      {posts.length > 0 && (
        <Section labelledBy="insights-heading">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading id="insights-heading" title="From the blog" intro="Plain guides on automation, AI, SEO and data." />
            <Link to="/blog" className="mb-10 inline-flex flex-none items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800">
              View all posts <ArrowRight />
            </Link>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </Section>
      )}

      {/* FAQ */}
      <Section tone="muted" labelledBy="faq-heading">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <SectionHeading id="faq-heading" title="Questions clients ask" />
          <FaqList faqs={faqs} />
        </div>
      </Section>

      <CtaBand />
    </div>
  );
}
