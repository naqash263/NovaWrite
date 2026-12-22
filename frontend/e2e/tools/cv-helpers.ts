// Shared by the CV builder specs: read exported PDF / Word files and seed a saved CV.
import zlib from 'node:zlib';
import type { Page } from '@playwright/test';

/** Reads the text lines a PDF draws: every `(…) Tj` / `[…] TJ` with its `x y Td` position, per page. */
export function pdfTextLines(pdf: Buffer): { page: number; x: number; y: number; text: string }[] {
  const raw = pdf.toString('latin1');
  const decode = (s: string) =>
    s.replace(/\\([nrtbf()\\]|[0-7]{1,3})/g, (_, c: string) =>
      /^[0-7]+$/.test(c) ? String.fromCharCode(parseInt(c, 8)) : ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' } as Record<string, string>)[c] ?? c,
    );
  const out: { page: number; x: number; y: number; text: string }[] = [];
  let page = 0;
  for (const m of raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    let content: string;
    try {
      content = zlib.inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1');
    } catch {
      content = m[1];
    }
    if (!/\bBT\b/.test(content)) continue;
    page += 1;
    for (const block of content.matchAll(/\bBT\b([\s\S]*?)\bET\b/g)) {
      let x = 0;
      let y = 0;
      for (const op of block[1].matchAll(/([-\d.]+) ([-\d.]+) (?:Td|TD)|(?:[-\d.]+ ){4}([-\d.]+) ([-\d.]+) Tm|\(((?:\\.|[^\\)])*)\) Tj|\[((?:\\.|[^\]])*)\] TJ/g)) {
        if (op[1] !== undefined) {
          x = Number(op[1]);
          y = Number(op[2]);
        } else if (op[3] !== undefined) {
          x = Number(op[3]);
          y = Number(op[4]);
        } else if (op[5] !== undefined) {
          out.push({ page, x, y, text: decode(op[5]) });
        } else if (op[6] !== undefined) {
          out.push({ page, x, y, text: [...op[6].matchAll(/\(((?:\\.|[^\\)])*)\)/g)].map((p) => decode(p[1])).join('') });
        }
      }
    }
  }
  return out;
}

/** Returns one file from a .zip (e.g. word/document.xml from a .docx) using only node:zlib. */
export function unzipEntry(zip: Buffer, name: string): string {
  const eocd = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = zip.readUInt16LE(eocd + 10);
  let p = zip.readUInt32LE(eocd + 16);
  for (let i = 0; i < count; i++) {
    const method = zip.readUInt16LE(p + 10);
    const size = zip.readUInt32LE(p + 20);
    const nameLength = zip.readUInt16LE(p + 28);
    const extraLength = zip.readUInt16LE(p + 30);
    const commentLength = zip.readUInt16LE(p + 32);
    const localHeader = zip.readUInt32LE(p + 42);
    if (zip.toString('utf8', p + 46, p + 46 + nameLength) === name) {
      const start = localHeader + 30 + zip.readUInt16LE(localHeader + 26) + zip.readUInt16LE(localHeader + 28);
      const data = zip.subarray(start, start + size);
      return (method === 8 ? zlib.inflateRawSync(data) : data).toString('utf8');
    }
    p += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error(`${name} not found in zip`);
}

export const longBullets = Array.from(
  { length: 12 },
  (_, i) => `- Led migration project ${i + 1} that cut infrastructure cost by 30% across five regional teams and improved deployment frequency.`,
).join('\n');

/** A complete CV as the builder stores it in localStorage. */
export const sampleCv = {
  fullName: 'Aisha Rahman',
  jobTitle: 'Senior Product Manager',
  email: 'aisha@example.com',
  phoneNumber: '+971 50 123 4567',
  address: 'Dubai, UAE',
  profilePictureUrl: '',
  professionalSummary: 'Product leader with 9 years of experience shipping B2B SaaS products in the Gulf region.',
  workExperience: [
    { jobTitle: 'Senior Product Manager', company: 'Careem', startDate: '2021-03', endDate: '', description: longBullets },
    { jobTitle: 'Product Manager', company: 'Noon', startDate: '2018-01', endDate: '2021-02', description: longBullets },
    { jobTitle: 'Business Analyst', company: 'Emirates NBD', startDate: '2015-06', endDate: '2017-12', description: longBullets },
  ],
  education: [{ degree: 'MBA', institution: 'INSEAD', graduationYear: '2015' }],
  skills: 'Roadmapping, SQL, A/B testing, Stakeholder management',
  projects: [{ name: 'Checkout Revamp', description: 'Rebuilt checkout flow.', technologies: 'React, Node.js', url: 'https://example.com/checkout', startDate: 'Jan 2022', endDate: 'Jun 2022' }],
  certificates: [{ name: 'PMP', issuer: 'PMI', date: '2019', credentialId: '', url: '' }],
  languages: [
    { language: 'Arabic', proficiency: 'Native' },
    { language: 'English', proficiency: 'Fluent' },
  ],
  achievements: [{ title: 'Product of the Year', description: 'Won the internal award for the checkout revamp.', date: '2022' }],
  references: [{ name: '', position: '', company: '', email: '', phone: '' }],
  interests: [{ category: 'Hobbies', items: 'Running, chess' }],
};

/** Seeds the builder's saved state once per tab (a reload keeps what the page saved since). */
export async function seedCv(page: Page, data: Record<string, unknown> = sampleCv, step = 10, extra: Record<string, string> = {}) {
  await page.addInitScript(
    ({ d, s, e }) => {
      if (sessionStorage.getItem('cv-seeded')) return;
      sessionStorage.setItem('cv-seeded', '1');
      localStorage.setItem('cv-builder-data', JSON.stringify(d));
      localStorage.setItem('cv-builder-step', String(s));
      for (const [k, v] of Object.entries(e)) localStorage.setItem(k, v);
    },
    { d: data, s: step, e: extra },
  );
}
