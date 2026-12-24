// First view of the home page. scripts/prerender.mjs renders this component into the static page, so
// it paints before the scripts arrive: keep it free of effects, and of entry animations, which would
// play twice when React takes over.
import { Link } from 'react-router-dom';
import { hero } from '../../data/profile';
import { ProductStage, ProductStrip } from './stage/ProductStage';
import type { Stage } from './stage/useProductStage';
import { ArrowRight, Container } from './ui';

export function HomeHero({ stage }: { stage: Stage }) {
  return (
  <section aria-labelledby="hero-heading" className="hero-light overflow-hidden text-white">
    <Container className="grid gap-10 pb-12 pt-12 sm:pt-16 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-10 lg:py-6">
      <div className="relative z-10">
        <h1 id="hero-heading">
          <span className="block text-lg font-medium text-sky-300">{hero.eyebrow}</span>
          <span className="title-xl mt-4 block">{hero.title}</span>
        </h1>
        <p className="mt-6 max-w-[48ch] text-lg leading-relaxed text-slate-300">{hero.subtitle}</p>
        <div className="mt-9 flex flex-col gap-4 sm:flex-row sm:items-center">
          <Link to="/contact" className="inline-flex items-center justify-center gap-2 rounded-lg bg-signal px-6 py-3.5 font-semibold text-slate-950 transition-colors hover:bg-white">
            Discuss a project <ArrowRight />
          </Link>
          <Link to="/case-studies" className="py-2 font-semibold text-white underline decoration-white/40 decoration-2 underline-offset-4 hover:decoration-white sm:px-2">
            Explore projects
          </Link>
        </div>
      </div>
      <ProductStage stage={stage} />
    </Container>
    <Container className="relative z-10 pb-8">
      <h2 className="mb-4 font-display text-xl font-semibold">Live products you can open today</h2>
      <ProductStrip stage={stage} />
    </Container>
  </section>
  );
}
