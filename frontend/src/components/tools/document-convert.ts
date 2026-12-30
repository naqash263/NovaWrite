// Converts documents in the browser: PDF, DOCX and TXT are read into simple blocks (headings, paragraphs,
// list items, table rows) and written as DOCX, PDF or TXT. Nothing is uploaded.
import type { Paragraph as DocxParagraph, Table as DocxTable } from 'docx';

export type SourceFormat = 'pdf' | 'docx' | 'txt';
export type TargetFormat = 'pdf' | 'docx' | 'txt';

interface Run {
  text: string;
  bold?: boolean;
  italic?: boolean;
}
export type Block =
  | { kind: 'heading'; level: 1 | 2 | 3; runs: Run[] }
  | { kind: 'text'; runs: Run[] }
  | { kind: 'item'; mark: string; depth: number; runs: Run[] }
  | { kind: 'table'; rows: string[][] };

/** An error whose message is written for the visitor. */
export class DocumentError extends Error {}

const plain = (runs: Run[]) => runs.map((r) => r.text).join('');
const isRtl = (text: string) => (text.match(/[\p{Script=Arabic}\p{Script=Hebrew}]/gu)?.length ?? 0) > (text.match(/\p{Script=Latin}/gu)?.length ?? 0);

// ---------------------------------------------------------------- Reading

function readTxt(data: ArrayBuffer): Block[] {
  const bytes = new Uint8Array(data);
  let text: string;
  if (bytes[0] === 0xff && bytes[1] === 0xfe) text = new TextDecoder('utf-16le').decode(data);
  else if (bytes[0] === 0xfe && bytes[1] === 0xff) text = new TextDecoder('utf-16be').decode(data);
  else {
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(data);
    } catch {
      text = new TextDecoder('windows-1252').decode(data);
    }
  }
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/\n+$/, '')
    .split('\n')
    .map((line) => ({ kind: 'text', runs: [{ text: line }] }));
}

function htmlBlocks(html: string): Block[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const blocks: Block[] = [];
  const runsOf = (el: Element, bold = false, italic = false): Run[] =>
    [...el.childNodes].flatMap((node): Run[] => {
      if (node.nodeType === Node.TEXT_NODE) return node.textContent ? [{ text: node.textContent, bold, italic }] : [];
      if (!(node instanceof Element) || /^(UL|OL|TABLE|IMG)$/.test(node.tagName)) return [];
      if (node.tagName === 'BR') return [{ text: '\n' }];
      return runsOf(node, bold || /^(STRONG|B)$/.test(node.tagName), italic || /^(EM|I)$/.test(node.tagName));
    });
  const visit = (parent: Element, depth: number) => {
    let number = 0;
    for (const el of parent.children) {
      const heading = /^H([1-6])$/.exec(el.tagName);
      if (heading) blocks.push({ kind: 'heading', level: Math.min(3, Number(heading[1])) as 1 | 2 | 3, runs: runsOf(el) });
      else if (el.tagName === 'UL' || el.tagName === 'OL') visit(el, depth + 1);
      else if (el.tagName === 'LI') {
        number += 1;
        blocks.push({ kind: 'item', mark: parent.tagName === 'OL' ? `${number}.` : '•', depth: Math.max(0, depth - 1), runs: runsOf(el) });
        visit(el, depth);
      } else if (el.tagName === 'TABLE') blocks.push({ kind: 'table', rows: [...el.querySelectorAll('tr')].map((tr) => [...tr.children].map((td) => (td.textContent ?? '').trim())) });
      else if (el.tagName === 'P') {
        const runs = runsOf(el);
        if (plain(runs).trim()) blocks.push({ kind: 'text', runs });
      }
    }
  };
  visit(doc.body, 0);
  return blocks;
}

async function readDocx(data: ArrayBuffer): Promise<Block[]> {
  const { default: mammoth } = await import('mammoth');
  try {
    return htmlBlocks((await mammoth.convertToHtml({ arrayBuffer: data })).value);
  } catch {
    throw new DocumentError('This file could not be opened as a Word document. It may be damaged, locked with a password, or not a real DOCX file.');
  }
}

interface Line {
  text: string;
  left: number;
  right: number;
  y: number;
  size: number;
}

/** Joins the lines of a page into paragraphs, headings and list items. */
function pdfBlocks(lines: Line[], bodySize: number, pageWidth: number): Block[] {
  const blocks: Block[] = [];
  const right = Math.max(...lines.map((l) => l.right));
  const left = Math.min(...lines.map((l) => l.left));
  let last: Line | null = null;
  for (const line of lines) {
    const item = /^\s*(?:[•▪◦‣●·]|[-–*](?=\s)|(\d{1,2}[.)])(?=\s))\s*(.*)$/u.exec(line.text);
    const heading = line.size > bodySize * 1.15 && line.text.length < 160;
    const block = blocks[blocks.length - 1];
    const rtl = isRtl(line.text);
    // A paragraph goes on when the line before was long, ran to the edge, and the gap is a normal line gap
    const full = last && last.right - last.left > pageWidth * 0.5 && (rtl ? last.left < left + (right - left) * 0.22 : last.right > right - (right - left) * 0.22);
    const near = last && last.y - line.y > 0 && last.y - line.y < Math.max(last.size, line.size) * 1.75 && Math.abs(last.size - line.size) < 1;
    if (block && block.kind !== 'table' && !item && near && (full || (heading && block.kind === 'heading'))) {
      const run = block.runs[0];
      run.text = /[\p{L}]-$/u.test(run.text) && /^\p{Ll}/u.test(line.text) ? run.text.slice(0, -1) + line.text : `${run.text} ${line.text}`;
    } else if (heading) blocks.push({ kind: 'heading', level: line.size > bodySize * 1.6 ? 1 : 2, runs: [{ text: line.text }] });
    else if (item) blocks.push({ kind: 'item', mark: item[1] ?? '•', depth: 0, runs: [{ text: item[2] }] });
    else blocks.push({ kind: 'text', runs: [{ text: line.text }] });
    last = line;
  }
  return blocks;
}

/** Many PDFs store Arabic as drawn shapes; as normal letters the text can be searched and edited. */
const letters = (text: string) => text.replace(/[\ufb50-\ufdff\ufe70-\ufeff]+/g, (shapes) => shapes.normalize('NFKC'));

async function readPdf(data: ArrayBuffer): Promise<Block[]> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const { default: PdfWorker } = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker');
  const port = new PdfWorker();
  const worker = pdfjs.PDFWorker.create({ port });
  try {
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(data), worker }).promise;
    const pages: { lines: Line[]; width: number }[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const { items } = await page.getTextContent();
      const lines: Line[] = [];
      let line: Line | null = null;
      for (const item of items) {
        if (!('str' in item)) continue;
        const [, , c, d, x, y] = item.transform as number[];
        const size = Math.hypot(c, d) || item.height;
        if (item.str.trim()) {
          if (!line || Math.abs(line.y - y) > size * 0.5) lines.push((line = { text: '', left: x, right: x, y, size }));
          // Words placed side by side without a space character between them
          const gap = Math.max(x - line.right, line.left - (x + item.width));
          if (line.text && !/\s$/.test(line.text) && !/^\s/.test(item.str) && gap > size * 0.15) line.text += gap > size * 2.5 ? '   ' : ' ';
          line.text += item.str;
          line.left = Math.min(line.left, x);
          line.right = Math.max(line.right, x + item.width);
          line.size = Math.max(line.size, size);
        } else if (line && item.str && !/\s$/.test(line.text)) line.text += ' ';
        if (item.hasEOL) line = null;
      }
      pages.push({ lines: lines.map((l) => ({ ...l, text: letters(l.text).trim() })).filter((l) => l.text), width: page.getViewport({ scale: 1 }).width });
    }
    const sizes = pages.flatMap((p) => p.lines).flatMap((l) => Array<number>(l.text.length).fill(Math.round(l.size * 2) / 2)).sort((a, b) => a - b);
    if (!sizes.length) throw new DocumentError('This PDF has no text in it. It is probably a scan or a photo, and this tool cannot read text from pictures.');
    const body = sizes[Math.floor(sizes.length / 2)];
    return pages.filter((p) => p.lines.length).flatMap((p) => pdfBlocks(p.lines, body, p.width));
  } catch (error) {
    if (error instanceof DocumentError) throw error;
    const name = (error as { name?: string })?.name;
    if (name === 'PasswordException') throw new DocumentError('This PDF is locked with a password. Save a copy without the password first.');
    throw new DocumentError('This file could not be read as a PDF. It may be damaged.');
  } finally {
    worker.destroy();
    port.terminate();
  }
}

// ---------------------------------------------------------------- Writing

function toText(blocks: Block[], source: SourceFormat): string {
  if (source === 'txt') return blocks.map((b) => (b.kind === 'table' ? '' : plain(b.runs))).join('\n');
  let out = '';
  blocks.forEach((b, i) => {
    const text = b.kind === 'table' ? b.rows.map((r) => r.join('\t')).join('\n') : b.kind === 'item' ? `${'  '.repeat(b.depth)}${b.mark === '•' ? '-' : b.mark} ${plain(b.runs)}` : plain(b.runs);
    // List items stand under each other; everything else gets an empty line between
    out += (i ? (b.kind === 'item' && blocks[i - 1].kind === 'item' ? '\n' : '\n\n') : '') + text;
  });
  return `${out}\n`;
}

async function toDocx(blocks: Block[]): Promise<Blob> {
  const { Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } = await import('docx');
  const levels = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3 };
  // Control characters make a DOCX unreadable
  // eslint-disable-next-line no-control-regex
  const clean = (text: string) => text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const children = blocks.map((b): DocxParagraph | DocxTable => {
    if (b.kind === 'table') {
      const columns = Math.max(1, ...b.rows.map((r) => r.length));
      return new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: b.rows.map((r) => new TableRow({ children: Array.from({ length: columns }, (_, i) => new TableCell({ children: [new Paragraph({ text: clean(r[i] ?? ''), bidirectional: isRtl(r[i] ?? '') })] })) })),
      });
    }
    const rtl = isRtl(plain(b.runs));
    const runs = b.runs.flatMap((r) => clean(r.text).split('\n').map((text, i) => new TextRun({ text, bold: r.bold, italics: r.italic, rightToLeft: rtl, break: i ? 1 : 0 })));
    if (b.kind === 'item' && b.mark !== '•') runs.unshift(new TextRun({ text: `${b.mark} `, rightToLeft: rtl }));
    return new Paragraph({
      children: runs,
      bidirectional: rtl,
      heading: b.kind === 'heading' ? levels[b.level] : undefined,
      bullet: b.kind === 'item' && b.mark === '•' ? { level: Math.min(b.depth, 8) } : undefined,
      spacing: { after: b.kind === 'item' ? 60 : 140 },
    });
  });
  return Packer.toBlob(new Document({ sections: [{ children }] }));
}

// The standard fonts inside every PDF reader know Western European letters only
const WIN_ANSI = /^[\t\n\r\u0020-\u007e\u00a0-\u00ff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]*$/;
const allText = (blocks: Block[]) => blocks.map((b) => (b.kind === 'table' ? b.rows.flat().join(' ') : plain(b.runs))).join('\n');

async function toPdf(blocks: Block[]): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  const margin = 56;
  const width = pdf.internal.pageSize.getWidth() - margin * 2;
  const bottom = pdf.internal.pageSize.getHeight() - margin;
  let y = margin;
  const room = (height: number) => {
    if (y + height > bottom) {
      pdf.addPage();
      y = margin;
    }
  };
  /** Writes runs word by word, so bold and italic can change inside a line. */
  const write = (runs: Run[], size: number, indent = 0, bold = false) => {
    const lineHeight = size * 1.4;
    pdf.setFontSize(size);
    let x = 0;
    room(lineHeight);
    const newLine = () => {
      y += lineHeight;
      x = 0;
      room(lineHeight);
    };
    for (const run of runs) {
      pdf.setFont('helvetica', (run.bold || bold ? 'bold' : '') + (run.italic ? 'italic' : '') || 'normal');
      for (let word of run.text.replace(/\t/g, '    ').split(/(\n| +)/)) {
        if (!word) continue;
        if (word === '\n') {
          newLine();
          continue;
        }
        if (x + pdf.getTextWidth(word) > width - indent) {
          if (/^ +$/.test(word)) continue;
          if (x) newLine();
          // A word longer than the line (a web address) is cut where it must be
          while (pdf.getTextWidth(word) > width - indent) {
            let n = word.length;
            while (n > 1 && pdf.getTextWidth(word.slice(0, n)) > width - indent) n--;
            pdf.text(word.slice(0, n), margin + indent, y + size);
            word = word.slice(n);
            newLine();
          }
        }
        pdf.text(word, margin + indent + x, y + size);
        x += pdf.getTextWidth(word);
      }
    }
    y += lineHeight;
  };
  for (const b of blocks) {
    if (b.kind === 'heading') {
      const size = { 1: 19, 2: 15, 3: 12.5 }[b.level];
      if (y > margin) y += size * 0.5;
      room(size * 3);
      write(b.runs, size, 0, true);
      y += 4;
    } else if (b.kind === 'item') {
      const indent = 18 + b.depth * 16;
      room(15.4);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(11);
      pdf.text(b.mark, margin + indent - 14, y + 11);
      write(b.runs, 11, indent);
      y += 2;
    } else if (b.kind === 'table') {
      const columns = Math.max(1, ...b.rows.map((r) => r.length));
      const cell = width / columns;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9.5);
      pdf.setDrawColor(190);
      for (const row of b.rows) {
        const cells = Array.from({ length: columns }, (_, i) => pdf.splitTextToSize(row[i] ?? '', cell - 10) as string[]);
        const height = Math.max(...cells.map((c) => c.length)) * 12.5 + 8;
        room(height);
        cells.forEach((lines, i) => {
          pdf.rect(margin + i * cell, y, cell, height);
          pdf.text(lines, margin + i * cell + 5, y + 13);
        });
        y += height;
      }
      y += 10;
    } else {
      write(b.runs, 11);
      y += 5;
    }
  }
  return pdf.output('blob');
}

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The document as a page to print: the browser has the fonts for Arabic, Urdu and every other script. */
function toPrintPage(blocks: Block[], title: string): string {
  const inline = (runs: Run[]) => runs.map((r) => `${r.bold ? '<b>' : ''}${r.italic ? '<i>' : ''}${escape(r.text)}${r.italic ? '</i>' : ''}${r.bold ? '</b>' : ''}`).join('');
  const body = blocks
    .map((b) => {
      if (b.kind === 'heading') return `<h${b.level} dir="auto">${inline(b.runs)}</h${b.level}>`;
      if (b.kind === 'item') return `<p class="item" dir="auto" style="margin-inline-start:${1.4 + b.depth}em">${escape(b.mark)} ${inline(b.runs)}</p>`;
      if (b.kind === 'table') return `<table dir="${isRtl(b.rows.flat().join(' ')) ? 'rtl' : 'ltr'}">${b.rows.map((r) => `<tr>${r.map((c) => `<td dir="auto">${escape(c)}</td>`).join('')}</tr>`).join('')}</table>`;
      return `<p dir="auto">${inline(b.runs) || '&nbsp;'}</p>`;
    })
    .join('\n');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escape(title)}</title><style>@page{size:A4;margin:20mm}body{font:11pt/1.5 Arial,sans-serif;color:#111;margin:0;overflow-wrap:anywhere}p{margin:0 0 6pt;white-space:pre-wrap}h1{font-size:19pt}h2{font-size:15pt}h3{font-size:12.5pt}h1,h2,h3{margin:12pt 0 5pt;break-after:avoid}.item{margin-bottom:2pt}table{border-collapse:collapse;width:100%;margin:6pt 0}td{border:1px solid #bbb;padding:3pt 5pt;vertical-align:top}@media screen{body{max-width:800px;margin:24px auto;padding:0 16px}}</style></head><body>${body}</body></html>`;
}

export type ConversionResult = { kind: 'file'; blob: Blob; name: string } | { kind: 'print'; html: string; name: string };

export async function convertDocument(file: File, source: SourceFormat, target: TargetFormat): Promise<ConversionResult> {
  const data = await file.arrayBuffer();
  const blocks = source === 'pdf' ? await readPdf(data) : source === 'docx' ? await readDocx(data) : readTxt(data);
  if (!allText(blocks).trim()) throw new DocumentError('There is no text in this document, so there is nothing to convert.');
  const name = `${file.name.replace(/\.[^.]+$/, '')}.${target}`;
  if (target === 'txt') return { kind: 'file', name, blob: new Blob(['\ufeff', toText(blocks, source)], { type: 'text/plain;charset=utf-8' }) };
  if (target === 'docx') return { kind: 'file', name, blob: await toDocx(blocks) };
  if (!WIN_ANSI.test(allText(blocks))) return { kind: 'print', name, html: toPrintPage(blocks, name.replace(/\.pdf$/, '')) };
  return { kind: 'file', name, blob: await toPdf(blocks) };
}
