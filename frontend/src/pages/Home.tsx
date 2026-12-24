import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/axios';
import { PostCard } from '../components/PostCard';
import { useSEO } from '../utils/seo';
import { pageMeta } from '../data/pageMeta';
import { useHomeSettings } from '../hooks/useHomeSettings';
import { aiExamples, profile, processSteps, automationQuestions, problemsSolved, industries, faqs } from '../data/profile';
import { services } from '../data/services';
import { featuredCaseStudies, getCaseStudy } from '../data/caseStudies';
import { toolGroups } from '../data/siteLinks';
import { personSchema, websiteSchema, businessSchema, faqSchema } from '../utils/schema';
import {
  Section,
  SectionHeading,
  CaseStudyCard,
  Tags,
  FaqList,
  CtaBand,
  ArrowRight,
  ServiceIcon,
} from '../components/site/ui';
import { ServicePanels } from '../components/site/ServicePanels';
import { HomeHero } from '../components/site/HomeHero';
import { useProductStage } from '../components/site/stage/useProductStage';
import type { Service } from '../data/services';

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

// One picture per item, in the order of the lists in data/profile.ts
const aiIcons: Service['icon'][] = ['agent', 'web', 'aisearch', 'crm'];
const stepIcons: Service['icon'][] = ['seo', 'pm', 'marketing', 'saas', 'web', 'qa', 'app', 'crm', 'ai'];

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

      {/* Services */}
      <Section labelledBy="expertise-heading">
        <SectionHeading
          id="expertise-heading"
          title="What I can do for you"
          intro="Hire me for one of these, or for the whole path from first idea to a tested launch and steady enquiries."
        />
        <ServicePanels />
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
          {aiExamples.map((example, i) => (
            <li key={example.title} className="rise">
              <span className="mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-signal text-slate-950">
                <ServiceIcon icon={aiIcons[i]} className="h-8 w-8" />
              </span>
              <h3 className="font-display text-xl font-semibold">{example.title}</h3>
              <p className="mt-2 text-slate-300">{example.text}</p>
              <Link to={`/case-studies/${example.caseStudy}`} className="mt-3 inline-block font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">
                {getCaseStudy(example.caseStudy)?.name} case study
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-12 flex flex-col gap-4 sm:flex-row sm:items-center">
          <Link to="/services/ai-agents-chatbots" className="inline-flex items-center justify-center gap-2 rounded-lg bg-signal px-6 py-3.5 font-semibold text-slate-950 transition-colors hover:bg-white">
            AI agents and chatbots <ArrowRight />
          </Link>
          <Link to="/services/ai-search-optimization" className="py-2 font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white sm:px-2">
            Get found in AI answers
          </Link>
        </div>

        <div className="mt-20 grid gap-12 border-t border-white/15 pt-14 lg:grid-cols-2 lg:items-start">
          <div>
            <h2 id="approach-heading" className="font-display text-3xl font-semibold">
              The process comes before the tool
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-slate-300">
              I don&apos;t begin by asking which AI tool to use. I ask what business process we are trying to improve, and choose the technology after these ten points are clear.
            </p>
          </div>
          <ol className="flex flex-wrap gap-3">
            {automationQuestions.map((q, i) => (
              <li key={q} className="flex items-center gap-2.5 rounded-full bg-white/10 py-2 pl-2 pr-4 font-medium">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-signal text-sm tabular-nums text-slate-950">{i + 1}</span>
                {q}
              </li>
            ))}
          </ol>
        </div>
      </Section>

      {/* About teaser */}
      <section aria-labelledby="about-heading" className="grid bg-blue-50 lg:grid-cols-2">
        <img src="/images/case-studies/cloudpos4u-kitchen-display.webp" alt="CloudPOS4U kitchen display above a restaurant counter" width={1200} height={751} loading="lazy" decoding="async" className="h-full max-h-[34rem] w-full object-cover" />
        <div className="px-5 py-14 sm:px-10 lg:max-w-[600px] lg:self-center lg:px-14">
          <h2 id="about-heading" className="title-lg text-slate-900">
            Not simply building software
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-slate-700">{profile.intro[0]}</p>
          <Link to="/about" className="mt-6 inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800">
            More about my background <ArrowRight />
          </Link>
        </div>
      </section>

      {/* Featured case studies */}
      <Section labelledBy="projects-heading">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <SectionHeading
            id="projects-heading"
            title="Case studies"
            intro="Live products in restaurant tech, family finance, children’s learning and AI, plus client work in hospitality, recruitment and events."
          />
          <Link to="/case-studies" className="mb-10 inline-flex flex-none items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800">
            All case studies <ArrowRight />
          </Link>
        </div>
        <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-6">
          {featuredCaseStudies.map((study, i) => (
            <div key={study.slug} className={i < 2 || i > 4 ? 'lg:col-span-3' : 'lg:col-span-2'}>
              <CaseStudyCard study={study} />
            </div>
          ))}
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
      <Section labelledBy="process-heading">
        <SectionHeading
          id="process-heading"
          title="A structured delivery lifecycle"
          intro="Every engagement follows the same nine stages, scaled to the size of the project."
        />
        <ol className="grid grid-cols-3 gap-x-2 gap-y-10 lg:grid-cols-9">
          {processSteps.map((s, i) => (
            <li key={s.step} className="rise relative text-center text-[0.95rem]">
              {i > 0 && <span aria-hidden="true" className="absolute right-[calc(50%+2.6rem)] top-8 hidden w-[calc(100%-5.2rem)] border-t-2 border-blue-200 lg:block" />}
              <span className="relative mx-auto grid h-16 w-16 place-items-center rounded-full bg-blue-700 text-white ring-8 ring-white">
                <ServiceIcon icon={stepIcons[i]} className="h-7 w-7" />
              </span>
              <h3 className="mt-3 font-display font-semibold leading-tight text-slate-900">{s.title}</h3>
            </li>
          ))}
        </ol>
        <Link to="/about#process" className="mt-8 inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800">
          See the full methodology <ArrowRight />
        </Link>
      </Section>

      {/* Problems */}
      <Section tone="muted" labelledBy="problems-heading">
        <SectionHeading
          id="problems-heading"
          title="Sound familiar?"
          intro="I can help when a company says:"
        />
        <ul className="flex flex-col gap-4">
          {problemsSolved.slice(0, 6).map((p, i) => (
            <li key={p} className={`rise max-w-[34rem] rounded-3xl px-6 py-4 font-display text-xl ${i % 2 ? 'self-end rounded-br-md bg-blue-700 text-white' : 'self-start rounded-bl-md bg-white text-slate-900'}`}>
              &ldquo;{p}&rdquo;
            </li>
          ))}
        </ul>
        <div className="mt-12">
          <h3 className="mb-4 font-display text-xl font-semibold text-slate-900">Industries</h3>
          <Tags items={industries} label="Industries" />
        </div>
      </Section>

      {/* Latest insights */}
      {posts.length > 0 && (
        <Section tone="muted" labelledBy="insights-heading">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading id="insights-heading" title="Latest insights" intro="Notes on automation, AI, SEO and delivery." />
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
      <Section labelledBy="faq-heading">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <SectionHeading id="faq-heading" title="Frequently asked questions" />
          <FaqList faqs={faqs} />
        </div>
      </Section>

      <CtaBand />
    </div>
  );
}
