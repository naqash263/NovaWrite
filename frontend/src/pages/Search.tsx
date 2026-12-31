import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSEO } from '../utils/seo';
import { searchContent, searchLabels, searchPages, type SearchItem, type SearchType } from '../utils/siteSearch';

const groups: { id: string; label: string; types: SearchType[] }[] = [
  { id: 'tools', label: 'Free tools', types: ['tool'] },
  { id: 'services', label: 'Services', types: ['service', 'page'] },
  { id: 'case-studies', label: 'Case studies', types: ['case-study', 'projects'] },
  { id: 'articles', label: 'Articles', types: ['blog'] },
  { id: 'workflows', label: 'Workflow templates', types: ['workflows'] },
  { id: 'community', label: 'Community', types: ['community'] },
];
const examples = ['CV builder', 'gratuity', 'WhatsApp chatbot', 'n8n webhook', 'SEO'];

export default function Search() {
  const [params, setParams] = useSearchParams();
  const query = (params.get('q') ?? '').trim();
  const [field, setField] = useState(query);
  const [group, setGroup] = useState('all');
  const [state, setState] = useState<{ query: string; items: SearchItem[]; failed: boolean }>({ query: '', items: [], failed: false });
  const loading = query !== '' && state.query !== query;

  useSEO({
    title: `Search${query ? `: ${query}` : ''} | Naqash Thaheem`,
    description: 'Search the free tools, services, case studies, articles, workflow templates and community cases on this site.',
    url: '/search',
    robots: 'noindex, follow',
  });

  // The address is the source, so a new search from the menu and the back button both work
  useEffect(() => {
    setField(query);
    setGroup('all');
    if (!query) return;
    const abort = new AbortController();
    void (async () => {
      const pages = await searchPages(query).catch(() => []);
      let failed = false;
      const content = await searchContent(query, { signal: abort.signal }).catch(() => {
        failed = true;
        return [];
      });
      if (!abort.signal.aborted) setState({ query, items: [...pages, ...content], failed });
    })();
    return () => abort.abort();
  }, [query]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (field.trim()) setParams({ q: field.trim() });
  };

  const items = loading ? [] : state.items;
  const tabs = groups.map((g) => ({ ...g, count: items.filter((i) => g.types.includes(i.type)).length })).filter((g) => g.count);
  const shown = group === 'all' ? items : items.filter((i) => groups.find((g) => g.id === group)?.types.includes(i.type));

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto w-full max-w-4xl px-5 py-10 sm:px-6">
        <h1 className="title-lg mb-5 text-slate-900">Search</h1>
        <form onSubmit={submit} role="search" className="flex flex-col gap-3 sm:flex-row">
          <label htmlFor="search-page" className="sr-only">
            Search the site
          </label>
          <input
            id="search-page"
            type="search"
            value={field}
            maxLength={100}
            onChange={(e) => setField(e.target.value)}
            placeholder="Search tools, services, articles…"
            className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-4 py-3 text-base focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
          <button type="submit" className="rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800">
            Search
          </button>
        </form>

        <p role="status" className="mt-5 text-sm text-slate-600">
          {loading ? 'Searching…' : query ? `${items.length} ${items.length === 1 ? 'result' : 'results'} for “${query}”` : ''}
        </p>
        {state.failed && !loading && query && (
          <p role="alert" className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Articles, templates and community cases could not be searched just now. Please try again in a minute.
          </p>
        )}

        {tabs.length > 1 && (
          <div role="group" aria-label="Show" className="mt-4 flex flex-wrap gap-2">
            {[{ id: 'all', label: 'All', count: items.length }, ...tabs].map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={group === t.id}
                onClick={() => setGroup(t.id)}
                className={`rounded-full border px-4 py-2 text-sm font-medium ${group === t.id ? 'border-blue-700 bg-blue-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'}`}
              >
                {t.label} ({t.count})
              </button>
            ))}
          </div>
        )}

        <ul className="mt-6 space-y-3">
          {shown.map((r) => (
            <li key={r.url}>
              <Link to={r.url} className="block rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:border-blue-300 hover:shadow-md">
                <span className="text-xs font-semibold text-blue-700">
                  {searchLabels[r.type]}
                  {r.solved ? ' · Solved' : ''}
                </span>
                <span className="mt-1 block font-display text-lg font-semibold text-slate-900">{r.title}</span>
                {r.description && <span className="mt-1 block text-sm text-slate-600">{r.description}</span>}
              </Link>
            </li>
          ))}
        </ul>

        {!loading && (!query || !items.length) && (
          <div className="mt-2 rounded-xl border border-slate-200 bg-white p-6">
            <p className="text-slate-700">{query ? 'Nothing matches all of these words. Try fewer or other words, for example:' : 'Try one of these:'}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {examples.map((e) => (
                <li key={e}>
                  <Link to={`/search?q=${encodeURIComponent(e)}`} className="block rounded-full border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:border-slate-400">
                    {e}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
