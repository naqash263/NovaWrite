// Writes the approved text for the website assistant. Run it after changing services, case studies or the profile:
//   npm run assistant:knowledge
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const vite = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { assistantKnowledge } = await vite.ssrLoadModule('/src/data/assistantKnowledge.ts');
const file = fileURLToPath(new URL('../../backend/resources/assistant/knowledge.json', import.meta.url));
writeFileSync(file, `${JSON.stringify(assistantKnowledge(), null, 2)}\n`);
console.log(`Wrote ${file}`);
await vite.close();
