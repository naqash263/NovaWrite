import { Link } from 'react-router-dom';
import { ClipboardCheck, Compass, Hammer, MessageCircleQuestion, Rocket, UserCheck, BarChart3 } from 'lucide-react';
import { useSEO } from '../utils/seo';
import { pageMeta } from '../data/pageMeta';
import { aboutPhases, aboutPromises, aboutWork, skillService } from '../data/about';
import { getCaseStudy } from '../data/caseStudies';
import { industries, skillGroups } from '../data/profile';
import { personSchema, breadcrumbSchema } from '../utils/schema';
import { AboutHero } from '../components/site/AboutHero';
import { ArrowRight, CtaBand, Section, SectionHeading, Tags } from '../components/site/ui';
import { IconTile } from '../components/site/visual';

const phaseIcons = [Compass, Hammer, Rocket];
const promiseIcons = [MessageCircleQuestion, UserCheck, BarChart3, ClipboardCheck];

export default function About() {
  useSEO({
    title: pageMeta.about.title,
    description: pageMeta.about.description,
    url: pageMeta.about.path,
    keywords: pageMeta.about.keywords,
    jsonLd: [
      { ...personSchema(), mainEntityOfPage: 'https://naqashthaheem.com/about' },
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'About', path: '/about' },
      ]),
    ],
  });

  return (
    <div className="bg-white text-slate-900">
      <AboutHero />

      <Section labelledBy="work-heading">
        <SectionHeading id="work-heading" title="What I do, and where I did it" intro="Six kinds of work that are often split between different people. Each one has a project you can read about." />
        <ul className="grid gap-x-8 gap-y-8 sm:grid-cols-2 sm:gap-y-10 lg:grid-cols-3">
          {aboutWork.map((work) => {
            const study = getCaseStudy(work.caseStudy)!;
            return (
              <li key={work.title} className="rise">
                <Link to={`/case-studies/${study.slug}`} data-testid="about-work" className="group grid grid-cols-[7rem_1fr] items-start gap-x-4 rounded-xl sm:block focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-4">
                  <span className="mt-1 block overflow-hidden rounded-xl bg-blue-50 sm:mt-0">
                    <img src={study.cover} alt="" width={800} height={450} loading="lazy" decoding="async" className="aspect-square w-full object-cover sm:aspect-video transition-transform duration-500 motion-safe:group-hover:scale-[1.03]" />
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-semibold text-slate-900 group-hover:text-blue-700 sm:mt-4">{work.title}</h3>
                  <p className="mt-1.5 text-slate-600">{work.text}</p>
                  <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700">
                    {study.name} case study <ArrowRight />
                  </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section id="process" tone="dark" labelledBy="method-heading">
        <SectionHeading id="method-heading" dark title="How a project runs" intro="Nine steps in three parts. At the end of each part you hold something you can use." />
        <ol className="grid gap-5 lg:grid-cols-3">
          {aboutPhases.map((phase, i) => (
            <li key={phase.title} className="rise flex flex-col rounded-2xl bg-white/[0.06] p-6 ring-1 ring-white/15">
              <div className="flex items-center gap-4">
                <IconTile icon={phaseIcons[i]} tone={i} />
                <h3 className="font-display text-2xl font-semibold">{phase.title}</h3>
              </div>
              <ol start={i * 3 + 1} className="mt-6 space-y-4">
                {phase.steps.map(([step, text], n) => (
                  <li key={step} className="grid grid-cols-[1.75rem_1fr] gap-x-2">
                    <span className="font-display text-lg font-semibold text-signal" aria-hidden="true">{i * 3 + n + 1}</span>
                    <div>
                      <h4 className="font-semibold leading-7">{step}</h4>
                      <p className="text-slate-300">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-auto pt-6">
                <span className="block border-t border-white/15 pt-4 text-slate-200">
                  <strong className="text-signal">You get:</strong> {phase.result}
                </span>
              </p>
            </li>
          ))}
        </ol>
      </Section>

      <Section labelledBy="promise-heading">
        <SectionHeading id="promise-heading" title="What you can expect from me" />
        <ul className="grid gap-x-12 gap-y-8 sm:grid-cols-2">
          {aboutPromises.map((p, i) => (
            <li key={p.title} className="rise flex gap-4">
              <IconTile icon={promiseIcons[i]} tone={i} className="h-14 w-14" />
              <div>
                <h3 className="font-display text-xl font-semibold text-slate-900">{p.title}</h3>
                <p className="mt-1 text-slate-600">{p.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="muted" labelledBy="skills-heading">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
          <div className="self-start lg:sticky lg:top-28 [&_ul>li]:bg-white [&_ul>li]:ring-1 [&_ul>li]:ring-slate-200">
            <h2 id="skills-heading" className="title-lg text-slate-900">Skills and tools</h2>
            <p className="mt-4 text-lg leading-relaxed text-slate-600">Looking for one tool? Open a group, or search this page.</p>
            <h3 className="mb-3 mt-8 font-semibold text-slate-900">Industries I have worked with or planned for</h3>
            <Tags items={industries} label="Industries" />
          </div>
          <div className="divide-y divide-slate-200 rounded-2xl bg-white px-5 ring-1 ring-slate-200 sm:px-7">
            {skillGroups.map((group, i) => (
              <details key={group.title} name="skills" open={i === 0} className="fold group [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                  <h3 className="font-display text-lg font-semibold text-slate-900">{group.title}</h3>
                  <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-blue-100 text-blue-800 transition group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <div className="pb-5">
                  <ul className="flex flex-wrap gap-2" aria-label={`${group.title} skills`}>
                    {group.skills.map((skill) => (
                      <li key={skill} className="rounded-md bg-blue-50 px-2.5 py-1 text-sm text-slate-700">{skill}</li>
                    ))}
                  </ul>
                  {skillService[group.title] && (
                    <Link to={`/services/${skillService[group.title]}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800">
                      See the {group.title} service <ArrowRight />
                    </Link>
                  )}
                </div>
              </details>
            ))}
          </div>
        </div>
      </Section>

      <CtaBand />
    </div>
  );
}
