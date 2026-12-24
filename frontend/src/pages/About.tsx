import { useSEO } from '../utils/seo';
import { pageMeta } from '../data/pageMeta';
import { profile, backgroundPillars, processSteps, skillGroups, deliveryPrinciples, industries } from '../data/profile';
import { Boxes, Bot, Building2, ClipboardList, Code2, Compass, FileText, FlaskConical, GraduationCap, Megaphone, Rocket, Search, ShieldCheck, Smartphone, Cloud, BarChart3, Flag, PencilRuler } from 'lucide-react';
import { Fold, IconTile, Picture } from '../components/site/visual';
import { art } from '../components/site/visualData';
import { personSchema, breadcrumbSchema } from '../utils/schema';
import { Section, SectionHeading, PageHero, CheckList, Tags, CtaBand } from '../components/site/ui';

const pillarIcons = [ClipboardList, Code2, Bot, ShieldCheck, Building2, Search];
const stepIcons = [Compass, FileText, ClipboardList, PencilRuler, Code2, FlaskConical, Rocket, GraduationCap, Flag];
const skillIcons = [ClipboardList, Bot, Smartphone, Megaphone, Search, Boxes, ShieldCheck, Code2, Cloud, BarChart3];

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
      <PageHero
        title="Business + Project Management + Technology + Quality"
        picture={art('service-technical-project-management')}
        pictureOnPhone
        lead={profile.shortVersion}
        breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'About' }]}
      />

      <Section labelledBy="about-me-heading">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <SectionHeading id="about-me-heading" title="From initial requirements through deployment" />
            <div className="space-y-4 text-lg leading-relaxed text-slate-600">
              {profile.intro.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
          <aside className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8" aria-labelledby="positioning-heading">
            <h3 id="positioning-heading" className="text-base font-semibold text-slate-500">
              At a glance
            </h3>
            <dl className="mt-5 space-y-4">
              <div>
                <dt className="text-sm text-slate-500">Role</dt>
                <dd className="font-semibold text-slate-900">{profile.headline}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Based in</dt>
                <dd className="font-semibold text-slate-900">{profile.location}, working with clients remotely</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Best fit</dt>
                <dd className="text-slate-700">
                  Projects where technology needs to connect multiple systems or departments.
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </Section>

      <Section tone="muted" labelledBy="background-heading">
        <SectionHeading
          id="background-heading"
          title="Disciplines usually handled by different people"
          intro="One person who can take a project from business problem to production."
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {backgroundPillars.map((pillar, i) => (
            <div key={pillar.title} className="rise flex gap-4 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
              <IconTile icon={pillarIcons[i % pillarIcons.length]} tone={i} className="h-14 w-14" />
              <div>
                <h3 className="font-display text-lg font-semibold text-slate-900">{pillar.title}</h3>
                <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-slate-600">{pillar.text}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="process" labelledBy="method-heading">
        <div className="mb-10 grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <Picture name="method" className="rise rounded-2xl" />
          <div className="[&>div]:mb-0">
            <SectionHeading id="method-heading" title="Project methodology" intro="Nine clear steps, with Agile delivery where it helps. Open a step to see what it covers." />
          </div>
        </div>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {processSteps.map((s, i) => (
            <li key={s.step} className="rise rounded-2xl p-5 ring-1 ring-slate-200">
              <div className="flex items-center gap-4">
                <IconTile icon={stepIcons[i % stepIcons.length]} tone={i} />
                <h3 className="font-display text-xl font-semibold text-slate-900">
                  <span className="text-slate-400">{Number(s.step)}.</span> {s.title}
                </h3>
              </div>
              <Fold label={s.verb}>
              <ul className="flex flex-wrap gap-1.5">
                {s.items.map((item) => (
                  <li key={item} className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-700">
                    {item}
                  </li>
                ))}
              </ul>
              </Fold>
            </li>
          ))}
        </ol>
      </Section>

      <Section tone="muted" labelledBy="skills-heading">
        <SectionHeading id="skills-heading" title="Technical skills" />
        <div className="grid items-start gap-4 sm:grid-cols-2">
          {skillGroups.map((group, i) => (
            <div key={group.title} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
              <div className="flex items-center gap-4">
                <IconTile icon={skillIcons[i % skillIcons.length]} tone={i} />
                <h3 className="font-display text-lg font-semibold text-slate-900">{group.title}</h3>
              </div>
              <Fold label={`${group.skills.length} skills`}>
              <ul className="flex flex-wrap gap-1.5" aria-label={`${group.title} skills`}>
                {group.skills.map((skill) => (
                  <li key={skill} className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-700">
                    {skill}
                  </li>
                ))}
              </ul>
              </Fold>
            </div>
          ))}
        </div>
      </Section>

      <Section labelledBy="value-heading">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
                        <h2 id="value-heading" className="title-lg text-slate-900">
              A project should not simply be technically functional
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-slate-600">
              My strongest contribution is usually where a business needs someone who can understand the operational problem, communicate with
              stakeholders, translate requirements into a technical solution, coordinate implementation, verify quality, and drive the project toward
              production.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
            <h3 className="mb-5 font-semibold text-slate-900">It should:</h3>
            <CheckList items={deliveryPrinciples} columns={1} />
          </div>
        </div>
        <div className="mt-12">
          <h3 className="mb-4 text-base font-semibold text-slate-500">Industries</h3>
          <Tags items={industries} label="Industries" />
        </div>
      </Section>

      <CtaBand />
    </div>
  );
}
