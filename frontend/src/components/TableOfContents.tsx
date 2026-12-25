import { useEffect, useState } from 'react';
import type { ArticleHeading } from '../utils/articleHeadings';

/** Links to the parts of an article; the part being read is marked. */
export default function TableOfContents({ headings, label = 'In this article' }: { headings: ArticleHeading[]; label?: string }) {
  const [current, setCurrent] = useState('');

  useEffect(() => {
    // The part whose heading was the last to pass the upper third of the screen. The area reaches far above
    // the screen, so a jump over several headings counts too.
    const observer = new IntersectionObserver(
      () => {
        const passed = headings.filter((h) => (document.getElementById(h.id)?.getBoundingClientRect().top ?? Infinity) < window.innerHeight / 3);
        setCurrent(passed[passed.length - 1]?.id ?? '');
      },
      { rootMargin: '1000000px 0px -66% 0px' },
    );
    headings.forEach((h) => {
      const el = document.getElementById(h.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [headings]);

  return (
    <nav aria-label={label}>
      <ol className="space-y-0.5 border-l-2 border-slate-200">
        {headings.map((h) => (
          <li key={h.id}>
            <a
              href={`#${h.id}`}
              aria-current={current === h.id ? 'true' : undefined}
              className={`-ml-0.5 block border-l-2 py-1.5 pl-4 text-sm leading-snug transition-colors ${
                current === h.id ? 'border-blue-700 font-semibold text-blue-800' : 'border-transparent text-slate-600 hover:border-slate-400 hover:text-slate-950'
              }`}
            >
              {h.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
