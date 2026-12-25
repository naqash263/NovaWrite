// The end of articles, workflow templates, projects and community cases: where to go next.
// The backend chooses the links (App\Support\RelatedLinks) and writes the same ones into the page for crawlers.
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import apiClient from '../../api/axios';
import { ArrowRight } from './ui';

interface PageLink {
  to: string;
  label: string;
}
interface Related {
  heading: string;
  same: PageLink[];
  other: PageLink[];
  newer: PageLink | null;
  older: PageLink | null;
  service: PageLink & { text: string };
  case_study: PageLink;
  tools: PageLink[];
}

function LinkList({ title, links }: { title: string; links: PageLink[] }) {
  if (!links.length) return null;
  return (
    <div>
      <h2 className="mb-3 text-xl font-semibold text-slate-900">{title}</h2>
      <ul className="divide-y divide-slate-200 border-y border-slate-200">
        {links.map((link) => (
          <li key={link.to}>
            <Link to={link.to} className="flex items-center justify-between gap-3 py-3 font-medium text-slate-700 [overflow-wrap:anywhere] hover:text-blue-700">
              {link.label} <ArrowRight className="h-4 w-4 flex-none" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function RelatedLinks({ type, slug }: { type: 'blog' | 'workflows' | 'projects' | 'community'; slug: string }) {
  const { data } = useQuery<Related>({
    queryKey: ['related-links', type, slug],
    queryFn: async () => (await apiClient.get(`/related/${type}/${encodeURIComponent(slug)}`)).data,
    staleTime: 10 * 60 * 1000,
  });
  if (!data?.service) return null;

  return (
    <nav aria-label="Related pages" className="mt-12 space-y-10" data-testid="related-links">
      <div className="grid gap-10 md:grid-cols-2">
        <LinkList title={data.heading} links={data.same} />
        <LinkList title="Also useful" links={[...data.other, data.case_study]} />
      </div>
      <div className="hero-light grid gap-8 rounded-2xl p-6 text-white sm:p-8 md:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="text-2xl font-semibold">{data.service.label}</h2>
          <p className="mt-2 text-slate-300">{data.service.text}</p>
          <Link to={data.service.to} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-signal px-5 py-3 font-semibold text-slate-950 transition-colors hover:bg-white">
            See this service <ArrowRight />
          </Link>
        </div>
        <div>
          <h2 className="text-lg font-semibold">Free tools for this</h2>
          <ul className="mt-2 space-y-1">
            {data.tools.map((tool) => (
              <li key={tool.to}>
                <Link to={tool.to} className="inline-block py-1 text-slate-200 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white">
                  {tool.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {(data.newer || data.older) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {([['Newer', data.newer, 'next'], ['Older', data.older, 'prev']] as const).map(
            ([name, link, rel]) =>
              link && (
                <Link key={name} to={link.to} rel={rel} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 transition-shadow hover:shadow-lg">
                  <span className="text-sm text-slate-500">{name}</span>
                  <span className="mt-1 block font-semibold text-slate-900 [overflow-wrap:anywhere]">{link.label}</span>
                </Link>
              ),
          )}
        </div>
      )}
    </nav>
  );
}
