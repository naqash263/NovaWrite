// First view of the About page. scripts/prerender.mjs renders this component into the static page,
// so keep it free of effects.
import { Link } from 'react-router-dom';
import { aboutFacts, aboutHero } from '../../data/about';
import { profile } from '../../data/profile';
import { aboutPicture } from '../../data/pageMeta';
import { ArrowRight, Breadcrumbs, Container } from './ui';
import { Portrait } from './Portrait';
import WhatsAppLink, { WhatsAppIcon } from './WhatsAppLink';

const phone = 'absolute aspect-[540/1169] rounded-[1.1rem] border-4 border-slate-950 bg-slate-950 object-cover shadow-2xl ring-1 ring-white/25 sm:rounded-[1.4rem]';

export function AboutHero() {
  return (
    <header className="hero-light overflow-hidden pb-12 pt-10 text-white sm:pt-14">
      <Container className="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-14">
        <div>
          <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'About' }]} />
          <h1>
            <span className="block text-lg font-medium text-sky-300">{aboutHero.eyebrow}</span>
            <span className="title-xl settle mt-3 block">{aboutHero.title}</span>
          </h1>
          <p className="settle mt-6 max-w-[52ch] text-lg leading-relaxed text-slate-300">{aboutHero.lead}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link to="/contact" className="inline-flex items-center justify-center gap-2 rounded-lg bg-signal px-6 py-3.5 font-semibold text-slate-950 transition-colors hover:bg-white">
              Discuss a project <ArrowRight />
            </Link>
            <WhatsAppLink place="about" className="inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3.5 font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white hover:text-slate-950">
              <WhatsAppIcon className="h-5 w-5" /> Ask on WhatsApp
            </WhatsAppLink>
            <a href={profile.sameAs[0]} target="_blank" rel="noopener noreferrer me" className="py-2 text-center font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white sm:px-2">
              LinkedIn<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </div>
        <figure className="settle-fade">
          <div className="relative pb-[15%] pr-[4%]">
            <img srcSet={aboutPicture.srcSet} sizes={aboutPicture.sizes} src={aboutPicture.src} alt="CloudPOS4U order screen on a restaurant counter" width={1200} height={751} fetchPriority="high" decoding="async" className="w-[88%] rounded-xl shadow-2xl ring-1 ring-white/15" />
            <Portrait sizes="(min-width: 1024px) 200px, 36vw" className="absolute bottom-0 left-[4%] w-[36%] max-w-[200px] rounded-2xl border-4 border-white shadow-2xl" />
            <img src="/images/case-studies/zakifi-kids-map.webp" srcSet="/images/case-studies/zakifi-kids-map-270.webp 270w, /images/case-studies/zakifi-kids-map.webp 540w" sizes="(min-width: 1024px) 110px, 19vw" alt="Zakifi Kids learning map on a phone" width={540} height={1169} decoding="async" className={`${phone} bottom-[4%] right-[21%] w-[19%]`} />
            <img src="/images/case-studies/zakifi-home.webp" srcSet="/images/case-studies/zakifi-home-270.webp 270w, /images/case-studies/zakifi-home.webp 540w" sizes="(min-width: 1024px) 125px, 22vw" alt="Zakifi family budget on a phone" width={540} height={1169} decoding="async" className={`${phone} bottom-0 right-0 w-[22%]`} />
          </div>
          <figcaption className="mt-3 text-sm text-slate-300">Me, and products I work on: CloudPOS4U, Zakifi Kids and Zakifi, with example data.</figcaption>
        </figure>
      </Container>
      <Container className="mt-10">
        <dl className="grid gap-5 border-t border-white/15 pt-7 sm:grid-cols-3 sm:gap-8">
          {aboutFacts.map(([number, text]) => (
            <div key={number} className="grid grid-cols-[8.5rem_1fr] gap-x-3 sm:block">
              <dt className="font-display text-2xl font-semibold text-signal sm:text-3xl">{number}</dt>
              <dd className="text-slate-300 sm:mt-1">{text}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </header>
  );
}
