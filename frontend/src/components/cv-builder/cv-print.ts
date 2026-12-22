// Prints the designed CV with the browser's own print engine, so colours, fonts, bullets and any
// script (Arabic, Urdu, …) come out as previewed. The person prints it or picks "Save as PDF".
import { escapeHtml } from './cv-render';

const SIZES: Record<string, string> = { a4: 'A4', letter: 'letter', legal: 'legal' };
const MARGINS: Record<string, string> = { narrow: '0.5in', normal: '1in', wide: '1.5in' };

export function printDocument(html: string, title: string, options: { pageSize?: string; margins?: string } = {}): string {
  const size = SIZES[(options.pageSize || 'a4').toLowerCase()] ?? 'A4';
  const margin = MARGINS[options.margins || 'normal'] ?? MARGINS.normal;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
@page { size: ${size}; margin: ${margin}; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; background: #fff; color: #1f2937; font-family: Arial, sans-serif; line-height: 1.45; overflow-wrap: anywhere; }
@media screen { body { max-width: 800px; margin: 24px auto; padding: 0 16px; } }
@media print {
  .cv-template { max-width: none !important; margin: 0 !important; box-shadow: none !important; overflow: visible !important; }
  h1, h2, h3, h4, .section-title, .experience-header, .education-header, .project-header { break-after: avoid; }
  li, p, .item-subtitle { break-inside: avoid; orphans: 2; widows: 2; }
}
</style></head><body>${html}</body></html>`;
}

/** Opens the print dialog in a new tab. Must run inside a click. Returns false when the pop-up was blocked. */
export function printCv(html: string, title: string, options: { pageSize?: string; margins?: string }): boolean {
  const tab = window.open('', '_blank');
  if (!tab) return false;
  tab.document.open();
  tab.document.write(printDocument(html, title, options));
  tab.document.close();
  // The photo must be decoded first, or it prints as an empty box.
  const images = [...tab.document.images].map((image) => image.decode().catch(() => undefined));
  const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
  void Promise.race([Promise.all(images), timeout]).then(() => {
    tab.focus();
    tab.print();
  });
  return true;
}
