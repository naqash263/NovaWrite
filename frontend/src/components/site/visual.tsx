// Pictures and icons that carry what long lists and paragraphs used to say.
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot, Braces, Calendar, Clock, Cloud, Code2, Database, FileText, Globe, Image, Mail, MessageCircle, Search, Server, Sheet, Users, Webhook, Workflow, Wrench, type LucideIcon,
} from 'lucide-react';
import { artSrcSet } from '../../data/pageMeta';
import type { Service } from '../../data/services';
import { ArrowRight } from './ui';
import { art } from './visualData';

export function Picture({ name, className = '' }: { name: string; className?: string }) {
  return <img srcSet={artSrcSet(art(name))} sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, calc(100vw - 2.5rem)" src={art(name)} alt="" width={1200} height={675} loading="lazy" decoding="async" className={`aspect-video w-full object-cover ${className}`} />;
}

const tones = ['bg-blue-100 text-blue-800', 'bg-amber-100 text-amber-900', 'bg-orange-100 text-orange-900', 'bg-emerald-100 text-emerald-900', 'bg-sky-100 text-sky-900'];

export function IconTile({ icon: Icon, tone = 0, className = 'h-12 w-12' }: { icon: LucideIcon; tone?: number; className?: string }) {
  return (
    <span className={`flex flex-none items-center justify-center rounded-xl ${tones[tone % tones.length]} ${className}`} aria-hidden="true">
      <Icon className="h-1/2 w-1/2" strokeWidth={1.75} />
    </span>
  );
}

export function ServiceTile({ service }: { service: Service }) {
  return (
    <Link
      to={`/services/${service.slug}`}
      data-testid="service-card"
      className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 transition-shadow hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
    >
      <span className="block overflow-hidden">
        <Picture name={`service-${service.slug}`} className="transition-transform duration-500 motion-safe:group-hover:scale-[1.04]" />
      </span>
      <span className="flex flex-1 flex-col p-5">
        <span className="font-display text-xl font-semibold text-slate-900 group-hover:text-blue-700">{service.name}</span>
        <span className="mt-1.5 line-clamp-2 text-slate-600">{service.summary}</span>
        <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-blue-700">
          See what is included <ArrowRight />
        </span>
      </span>
    </Link>
  );
}

/** Shows the first items; the rest stay in the page, one tap away. */
export function Fold({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="fold group mt-4 [&_summary::-webkit-details-marker]:hidden">
      <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-lg px-1 py-2 text-sm font-semibold text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 transition group-open:rotate-45" aria-hidden="true">+</span>
        {label}
      </summary>
      <div className="pt-3">{children}</div>
    </details>
  );
}

const stepIcons: [RegExp, LucideIcon][] = [
  [/webhook|trigger/i, Webhook],
  [/twilio|sms|whatsapp|telegram|slack|chat ?trigger|messag/i, MessageCircle],
  [/gmail|mail|outlook/i, Mail],
  [/calendar/i, Calendar],
  [/sheet|airtable|excel/i, Sheet],
  [/gpt|openai|claude|anthropic|gemini|llm|langchain|agent|\bai\b|ollama|groq|grok|chat model|openrouter|flash/i, Bot],
  [/postgres|supabase|sql|database|memory|redis|vector|pinecone|qdrant/i, Database],
  [/drive|dropbox|s3|storage/i, Cloud],
  [/image|photo|video/i, Image],
  [/search|analytics|serp/i, Search],
  [/hubspot|crm|zoho|linkedin/i, Users],
  [/schedule|cron|wait/i, Clock],
  [/code|javascript|python|parser/i, Code2],
  [/http|api|request/i, Braces],
  [/browser|airtop|web|bolt/i, Globe],
  [/docker|server/i, Server],
  [/pdf|document|docs|notion/i, FileText],
  [/n8n|make|zapier/i, Workflow],
];

/** "\"Gmail/Email\"" and "@n8n/n8n-nodes-langchain.lmChatOpenAi" both become readable names. */
function stepName(tool: string): string {
  const clean = tool.replace(/^[\s"']+|[\s"']+$/g, '');
  const node = clean.match(/n8n-nodes[\w-]*\.(\w+)$/);
  return node ? node[1].replace(/^lm/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase()) : clean;
}

/** The tools of a workflow drawn as connected steps. */
export function WorkflowPicture({ tools }: { tools: unknown }) {
  const names = [...new Set((Array.isArray(tools) ? tools : []).filter((t): t is string => typeof t === 'string').map(stepName))].filter((n) => n && !/^(n8n|sticky note|set)$/i.test(n));
  const shown = names.slice(0, 4);
  const colors = ['bg-orange-400', 'bg-white', 'bg-signal', 'bg-emerald-400'];
  return (
    <div className="hero-light relative px-4 py-8 text-white">
      {shown.length > 0 && (
        <ol className="relative flex justify-between gap-2" aria-label="Main tools">
          <li className="absolute inset-x-[12%] top-7 h-0.5 bg-white/25" aria-hidden="true">
            <span className="flow-dot absolute -top-1 h-2.5 w-2.5 rounded-full bg-signal" />
          </li>
          {shown.map((name, i) => {
            const Icon = stepIcons.find(([pattern]) => pattern.test(name))?.[1] ?? Wrench;
            return (
              <li key={name} className="relative flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                <span className={`flex h-14 w-14 items-center justify-center rounded-2xl text-slate-950 shadow-lg ${colors[i]}`} aria-hidden="true">
                  <Icon className="h-7 w-7" strokeWidth={1.75} />
                </span>
                <span className="line-clamp-2 w-full break-words text-xs font-medium text-slate-200">{name}</span>
              </li>
            );
          })}
        </ol>
      )}
      {names.length > 4 && <p className="mt-3 text-center text-xs text-slate-300">and {names.length - 4} more</p>}
    </div>
  );
}
