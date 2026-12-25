export interface ArticleHeading {
  id: string;
  text: string;
}

/**
 * Gives the headings of an article an address and lists the main ones, so the contents list can link to them.
 * Addresses that the article already has stay, because its own links and links from other sites use them.
 */
export function articleHeadings(html: string): { html: string; headings: ArticleHeading[] } {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  // The page shows its own list, so one written into the text would be there twice
  doc.querySelectorAll('h2, h3, h4').forEach((el) => {
    if (!/^(table of )?contents$/i.test((el.textContent || '').trim())) return;
    const list = el.nextElementSibling;
    if (list?.matches('ul, ol, nav')) list.remove();
    el.remove();
  });
  const used = new Set(Array.from(doc.querySelectorAll('[id]'), (el) => el.id));
  const headings: ArticleHeading[] = [];
  doc.querySelectorAll('h2, h3').forEach((el) => {
    const text = (el.textContent || '').trim();
    if (!text) return;
    if (!el.id) {
      const base = text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'part';
      let free = base;
      for (let n = 2; used.has(free); n++) free = `${base}-${n}`;
      used.add(free);
      el.id = free;
    }
    // Lets keyboard users carry on from the heading they jumped to
    el.setAttribute('tabindex', '-1');
    if (el.tagName === 'H2') headings.push({ id: el.id, text });
  });
  // The short answer stands out as a box of its own
  const short = Array.from(doc.querySelectorAll('h2')).find((el) => /^the short answer$/i.test((el.textContent || '').trim()));
  if (short) {
    const box = doc.createElement('div');
    box.className = 'answer';
    short.before(box);
    let next: Element | null = short;
    while (next && (next === short || next.matches('p, ul, ol'))) {
      const after: Element | null = next.nextElementSibling;
      box.append(next);
      next = after;
    }
  }
  // Wide tables scroll inside their own box on phones
  doc.querySelectorAll('table').forEach((table) => {
    const box = doc.createElement('div');
    box.className = 'overflow-x-auto';
    box.setAttribute('tabindex', '0');
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Table');
    table.replaceWith(box);
    box.append(table);
  });
  return { html: doc.body.innerHTML, headings };
}

/** Whole minutes at 220 words a minute, code left out. */
export function readingMinutes(html: string): number {
  const words = html.replace(/<pre[\s\S]*?<\/pre>/g, ' ').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}
