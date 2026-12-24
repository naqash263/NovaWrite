import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/axios';
import { PostCard } from '../components/PostCard';
import { useSEO } from '../utils/seo';
import { pageMeta } from '../data/pageMeta';
import { useHomeSettings } from '../hooks/useHomeSettings';
import { aiExamples, hero, profile, experienceAreas, processSteps, automationQuestions, problemsSolved, industries, faqs } from '../data/profile';
import { services } from '../data/services';
import { featuredCaseStudies, getCaseStudy } from '../data/caseStudies';
import { toolGroups } from '../data/siteLinks';
import { personSchema, websiteSchema, businessSchema, faqSchema } from '../utils/schema';
import {
  Container,
  Section,
  SectionHeading,
  ServiceDirectory,
  CaseStudyCard,
  CheckList,
  Tags,
  FaqList,
  CtaBand,
  ArrowRight,
} from '../components/site/ui';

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

const liveProducts = [
  { name: 'CloudPOS4U', where: 'Web and Android', to: '/case-studies/cloudpos4u-restaurant-pos-saas' },
  { name: 'Zakifi', where: 'Android', to: '/case-studies/zakifi-muslim-family-budget-app' },
  { name: 'Zakifi Kids', where: 'Android and web', to: '/case-studies/zakifi-kids-learning-app' },
  { name: 'SocialAI Prompter', where: 'Mac and web', to: '/case-studies/socialai-prompter-teleprompter' },
  { name: 'TimeToTime Tools', where: 'Web', to: '/case-studies/timetotime-online-tools' },
];

export default function Home() {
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

      {/* Hero */}
      <section aria-labelledby="hero-heading" className="overflow-hidden bg-blue-50">
        <Container className="grid gap-12 pb-16 pt-12 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-14 lg:pb-24 lg:pt-20">
          <div>
            <h1 id="hero-heading">
              <span className="block text-lg font-medium text-blue-700">{hero.eyebrow}</span>
              <span className="title-xl settle mt-4 block text-slate-900">{hero.title}</span>
            </h1>
            <p className="mt-6 max-w-[54ch] text-lg leading-relaxed text-slate-700 sm:text-xl">{hero.subtitle}</p>
            <div className="mt-9 flex flex-col gap-4 sm:flex-row sm:items-center">
              <Link
                to="/contact"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-3.5 font-semibold text-white transition-colors hover:bg-blue-900"
              >
                Discuss a project <ArrowRight />
              </Link>
              <Link to="/case-studies" className="py-2 font-semibold text-slate-900 underline sm:px-2 decoration-blue-300 decoration-2 underline-offset-4 hover:decoration-blue-700">
                Explore projects
              </Link>
            </div>
          </div>

          {/* Real products, not illustrations */}
          <div className="relative mx-auto w-full max-w-[560px] pb-10 pl-6 pr-2 sm:pl-14" data-testid="hero-products">
            <img
              src="/images/case-studies/cloudpos4u-pos.webp"
              srcSet="/images/case-studies/cloudpos4u-pos-480.webp 480w, /images/case-studies/cloudpos4u-pos-800.webp 800w, /images/case-studies/cloudpos4u-pos.webp 1200w"
              sizes="(min-width: 1024px) 464px, (min-width: 600px) 500px, 88vw"
              alt="CloudPOS4U restaurant order screen on a counter terminal"
              width={1200}
              height={751}
              fetchPriority="high"
              className="settle w-full rounded-xl"
            />
            <img
              src="/images/case-studies/zakifi-home.webp"
              srcSet="/images/case-studies/zakifi-home-270.webp 270w, /images/case-studies/zakifi-home.webp 540w"
              sizes="(min-width: 600px) 160px, 28vw"
              alt="Zakifi budget app home screen on a phone"
              width={540}
              height={1169}
              className="settle-fade absolute -bottom-2 left-0 w-[29%] rounded-[1.4rem] border-[5px] border-slate-950 sm:left-2"
              style={{ animationDelay: '0.12s' }}
            />
            <img
              src="/images/case-studies/socialai-strip.webp"
              srcSet="/images/case-studies/socialai-strip-480.webp 480w, /images/case-studies/socialai-strip.webp 1200w"
              sizes="(min-width: 600px) 290px, 55vw"
              alt="SocialAI Prompter script strip on top of a video call"
              width={1200}
              height={750}
              className="settle-fade relative -mt-6 ml-auto w-[62%] rounded-lg border-4 border-blue-50"
              style={{ animationDelay: '0.24s' }}
            />
          </div>
        </Container>
      </section>

      {/* Live products */}
      <section aria-labelledby="live-heading" className="bg-slate-950 text-white">
        <Container className="grid gap-x-12 gap-y-6 py-8 lg:grid-cols-[auto_1fr] lg:items-center">
          <h2 id="live-heading" className="font-display text-xl font-semibold">
            Live products you can open today
          </h2>
          <ul className="flex flex-wrap gap-x-8 gap-y-4 lg:justify-end">
            {liveProducts.map((p) => (
              <li key={p.name}>
                <Link to={p.to} className="group block">
                  <span className="block font-semibold group-hover:text-signal">{p.name}</span>
                  <span className="block text-sm text-slate-400">{p.where}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Services */}
      <Section labelledBy="expertise-heading">
        <SectionHeading
          id="expertise-heading"
          title="What I can do for you"
          intro="Hire me for one of these, or for the whole path from first idea to a tested launch and steady enquiries."
        />
        <ServiceDirectory />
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
          {aiExamples.map((example) => (
            <li key={example.title} className="rise border-t-2 border-signal pt-4">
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
          <ol className="grid gap-x-10 sm:grid-cols-2">
            {automationQuestions.map((q, i) => (
              <li key={q} className="flex items-baseline gap-4 border-t border-white/15 py-3.5 text-lg">
                <span className="w-6 tabular-nums text-signal">{i + 1}</span>
                <span className="text-slate-100">{q}</span>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      {/* About teaser */}
      <Section tone="muted" labelledBy="about-heading">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <h2 id="about-heading" className="title-lg text-slate-900">
              Not simply building software
            </h2>
            {profile.intro.map((p) => (
              <p key={p} className="mt-4 text-lg leading-relaxed text-slate-600">
                {p}
              </p>
            ))}
            <Link to="/about" className="mt-6 inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800">
              More about my background <ArrowRight />
            </Link>
          </div>
          <div>
            <h3 className="mb-5 font-display text-xl font-semibold text-slate-900">Project experience includes</h3>
            <CheckList items={experienceAreas} />
          </div>
        </div>
      </Section>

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
        <ol className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {processSteps.map((s) => (
            <li key={s.step} className="rise border-t-2 border-blue-700 pt-4">
              <h3 className="font-display text-xl font-semibold text-slate-900">
                <span className="mr-2 tabular-nums text-blue-700">{Number(s.step)}</span>
                {s.title}
              </h3>
              <p className="mt-2 text-slate-600">
                {s.verb}: {s.items.slice(0, 4).join(', ').toLowerCase()}
                {s.items.length > 4 ? '…' : ''}
              </p>
            </li>
          ))}
        </ol>
        <Link to="/about#process" className="mt-8 inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800">
          See the full methodology <ArrowRight />
        </Link>
      </Section>

      {/* Problems */}
      <Section labelledBy="problems-heading">
        <SectionHeading
          id="problems-heading"
          title="Sound familiar?"
          intro="I can help when a company says:"
        />
        <ul className="gap-x-12 sm:columns-2">
          {problemsSolved.slice(0, 10).map((p) => (
            <li key={p} className="break-inside-avoid border-t border-slate-200 py-4 font-display text-xl text-slate-900">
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
