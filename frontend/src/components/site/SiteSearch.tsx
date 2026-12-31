import { useEffect, useId, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchContent, searchLabels, searchPages, type SearchItem } from '../../utils/siteSearch';

interface SiteSearchProps {
  id: string;
  autoFocus?: boolean;
  onDone: () => void;
}

/** Search field of the menu with suggestions, after the ARIA "combobox with a list" pattern. */
export default function SiteSearch({ id, autoFocus, onDone }: SiteSearchProps) {
  const navigate = useNavigate();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [pages, setPages] = useState<SearchItem[]>([]);
  const [content, setContent] = useState<SearchItem[]>([]);
  const [checked, setChecked] = useState(''); // the text the results belong to
  const [active, setActive] = useState(-1);
  const [closed, setClosed] = useState(false);

  const text = query.trim();
  useEffect(() => {
    setActive(-1);
    if (text.length < 2) {
      setPages([]);
      setContent([]);
      setChecked('');
      return;
    }
    const abort = new AbortController();
    void searchPages(text, 5).then((found) => !abort.signal.aborted && setPages(found)).catch(() => undefined);
    const timer = setTimeout(async () => {
      const found = await searchContent(text, { suggest: true, signal: abort.signal }).catch(() => []);
      if (abort.signal.aborted) return;
      setContent(found);
      setChecked(text);
    }, 250);
    return () => {
      abort.abort();
      clearTimeout(timer);
    };
  }, [text]);

  // At most two of a kind first, so one kind does not fill the list
  const mixed = [...content.filter((r, i) => content.slice(0, i).filter((x) => x.type === r.type).length < 2)];
  const suggestions = text.length < 2 ? [] : [...pages, ...mixed.slice(0, Math.max(3, 8 - pages.length))];
  const all = `/search?q=${encodeURIComponent(text)}`;
  const options = suggestions.length ? [...suggestions.map((s) => s.url), all] : [];
  const open = !closed && options.length > 0;

  const go = (url: string) => {
    onDone();
    setQuery('');
    navigate(url);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (text) go(open && active >= 0 ? options[active] : all);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && options.length) {
      event.preventDefault();
      setClosed(false);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((current) => (current === -1 && step === -1 ? options.length - 1 : (current + step + options.length + 1) % (options.length + 1) === options.length ? -1 : current + step));
    } else if (event.key === 'Escape' && open) {
      // First the list, then (in the header) the whole search box
      event.stopPropagation();
      event.nativeEvent.stopImmediatePropagation();
      setClosed(true);
      setActive(-1);
    }
  };

  const option = (index: number) => ({
    id: `${listId}-${index}`,
    role: 'option',
    'aria-selected': index === active,
    onMouseEnter: () => setActive(index),
    // Keeps the focus in the field until the click arrives
    onMouseDown: (event: React.MouseEvent) => event.preventDefault(),
    onClick: () => go(options[index]),
    className: `cursor-pointer rounded-lg px-3 py-2 ${index === active ? 'bg-blue-50' : ''}`,
  });

  return (
    <form onSubmit={submit} role="search">
      <label htmlFor={id} className="sr-only">
        Search the site
      </label>
      <input
        id={id}
        type="search"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        autoFocus={autoFocus}
        enterKeyHint="search"
        value={query}
        maxLength={100}
        onChange={(e) => {
          setQuery(e.target.value);
          setClosed(false);
        }}
        onKeyDown={onKeyDown}
        placeholder="Search tools, services, articles…"
        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 lg:text-sm"
      />
      <ul id={listId} role="listbox" aria-label="Suggestions" hidden={!open} className="mt-2 max-h-[60vh] overflow-y-auto">
        {open &&
          suggestions.map((s, i) => (
            <li key={s.url} {...option(i)}>
              <span className="block truncate text-sm font-medium text-slate-900">{s.title}</span>
              <span className="block text-xs text-slate-500">{searchLabels[s.type]}</span>
            </li>
          ))}
        {open && (
          <li {...option(options.length - 1)}>
            <span className="text-sm font-medium text-blue-700">See all results for “{text}”</span>
          </li>
        )}
      </ul>
      <p role="status" className={checked === text && text && !options.length ? 'mt-2 text-sm text-slate-600' : 'sr-only'}>
        {checked === text && text ? (options.length ? `${suggestions.length} suggestions` : `No quick match for “${text}”. Press Enter to search all texts.`) : ''}
      </p>
    </form>
  );
}
