// Top of the list pages. scripts/prerender.mjs renders this component into the static page, so its
// text and picture show before the scripts arrive. Keep it free of effects.
import { pageHeroes } from '../../data/pageMeta';
import { Link } from 'react-router-dom';
import { ArrowRight, PageHero } from './ui';

export type ListHeroPage = 'workflows' | 'projects' | 'services';

export function ListHero({ page }: { page: ListHeroPage }) {
  const { title, lead, picture, name } = pageHeroes[page];
  return <PageHero title={title} lead={lead} picture={picture} pictureOnPhone breadcrumbs={[{ name: 'Home', path: '/' }, { name }]} />;
}

export function CommunityHero({ stats }: { stats?: { solved: number; total: number } }) {
  const { title, lead, picture, name } = pageHeroes.community;
  return (
    <PageHero title={title} lead={lead} picture={picture} pictureOnPhone breadcrumbs={[{ name: 'Home', path: '/' }, { name }]}>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link to="/community/issues/create" className="inline-flex items-center gap-2 rounded-lg bg-signal px-6 py-3.5 font-semibold text-slate-950 transition-colors hover:bg-white">
          Ask a question <ArrowRight />
        </Link>
        {/* The line is there before its numbers, so nothing moves when they arrive */}
        <p className="min-h-6 w-full text-slate-300 sm:w-auto">
          {stats && (
            <>
              <strong className="text-white">{stats.solved}</strong> solved of <strong className="text-white">{stats.total}</strong>
            </>
          )}
        </p>
      </div>
    </PageHero>
  );
}
