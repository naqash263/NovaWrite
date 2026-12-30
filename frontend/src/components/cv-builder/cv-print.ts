// Prints the designed CV with the browser's own print engine, so colours, fonts, bullets and any
// script (Arabic, Urdu, …) come out as previewed. The person prints it or picks "Save as PDF".
import { escapeHtml } from './cv-render';

const SIZES: Record<string, string> = { a4: 'A4', letter: 'letter', legal: 'legal' };
const MARGINS: Record<string, string> = { narrow: '0.5in', normal: '0.75in', wide: '1in' };
/** Page sizes in inches. */
const PAGE_IN: Record<string, [number, number]> = { A4: [8.268, 11.693], letter: [8.5, 11], legal: [8.5, 14] };

export function printDocument(html: string, title: string, options: { pageSize?: string; margins?: string } = {}): string {
  const size = SIZES[(options.pageSize || 'a4').toLowerCase()] ?? 'A4';
  const margin = MARGINS[options.margins || 'normal'] ?? MARGINS.normal;
  return `<!doctype html><html lang="${html.includes('dir="rtl"') ? 'ar' : 'en'}"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
@page { size: ${size}; margin: ${margin}; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; background: #fff; color: #1f2937; font-family: Arial, sans-serif; line-height: 1.45; overflow-wrap: anywhere; }
h1, h2, h3, h4, p { margin-top: 0; margin-bottom: 0; }
@media screen { body { max-width: 800px; margin: 24px auto; padding: 0 16px; } }
@media print {
  .cv-template { max-width: none !important; margin: 0 !important; box-shadow: none !important; overflow: visible !important; }
  h1, h2, h3, h4, .section-title, .experience-header, .education-header, .project-header { break-after: avoid; }
  section { break-inside: auto; }
  li, p, .item-subtitle { break-inside: avoid; orphans: 2; widows: 2; }
}
</style></head><body>${html}</body></html>`;
}

/**
 * A few lines alone on a last page look like a mistake. When less than a quarter of it would be used,
 * the CV is made up to 10% smaller so that it ends on the page before. Longer CVs keep their size.
 */
function fitLastPage(doc: Document, options: { pageSize?: string; margins?: string }) {
  const cv = doc.querySelector<HTMLElement>('.cv-template');
  if (!cv) return;
  const [width, height] = PAGE_IN[SIZES[(options.pageSize || 'a4').toLowerCase()] ?? 'A4'];
  const margin = parseFloat(MARGINS[options.margins || 'normal'] ?? MARGINS.normal);
  const page = (height - 2 * margin) * 96;
  // Measured as it prints: the width of the paper and the print rules of the design
  const sheets = [...doc.querySelectorAll('style')].map((el) => [el, el.textContent ?? ''] as const);
  for (const [el, css] of sheets) el.textContent = css.replace(/@media print/g, '@media all').replace(/@media screen/g, '@media not all');
  doc.body.style.width = `${(width - 2 * margin) * 96}px`;
  const pages = () => cv.getBoundingClientRect().height / page;
  const full = Math.floor(pages());
  if (full >= 1 && pages() - full < 0.25) {
    // 2% spare: breaks between entries never fill a page completely
    for (let size = 0.99; size >= 0.9 && pages() > full * 0.98; size -= 0.01) cv.style.zoom = String(size);
    if (pages() > full * 0.98) cv.style.zoom = '';
  }
  for (const [el, css] of sheets) el.textContent = css;
  doc.body.style.width = '';
}

/** Opens the print dialog in a new tab. Must run inside a click. Returns false when the pop-up was blocked. */
export function printCv(html: string, title: string, options: { pageSize?: string; margins?: string }): boolean {
  const tab = window.open('', '_blank');
  if (!tab) return false;
  tab.document.open();
  tab.document.write(printDocument(html, title, options));
  tab.document.close();
  fitLastPage(tab.document, options);
  // The photo must be decoded first, or it prints as an empty box.
  const images = [...tab.document.images].map((image) => image.decode().catch(() => undefined));
  const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
  void Promise.race([Promise.all(images), timeout]).then(() => {
    tab.focus();
    tab.print();
  });
  return true;
}
