// Top of the list pages. scripts/prerender.mjs renders this component into the static page, so its
// text and picture show before the scripts arrive. Keep it free of effects.
import { pageHeroes } from '../../data/pageMeta';
import { PageHero } from './ui';

export type ListHeroPage = 'workflows' | 'projects' | 'services';

export function ListHero({ page }: { page: ListHeroPage }) {
  const { title, lead, picture, name } = pageHeroes[page];
  return <PageHero title={title} lead={lead} picture={picture} pictureOnPhone breadcrumbs={[{ name: 'Home', path: '/' }, { name }]} />;
}
