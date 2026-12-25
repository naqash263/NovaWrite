// Shared look of every tool page: the free tools and the career tools.
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumbs, Container } from './ui';

/** Dark top with the tool's name and answer. The tool itself starts on its lower edge, so it is in view at once. */
export function ToolHero({ icon, title, answer, badges, breadcrumbs }: { icon: string; title: string; answer: string; badges: string[]; breadcrumbs: { name: string; path?: string }[] }) {
  // Phones show the first lines, so the tool is near the top of the screen
  const [open, setOpen] = useState(false);
  return (
    <header className="hero-light pb-24 pt-6 text-white sm:pt-8">
      <Container className="!max-w-[1280px]">
        <Breadcrumbs items={breadcrumbs} />
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 flex-none items-center justify-center rounded-2xl bg-white text-3xl shadow-lg sm:h-16 sm:w-16 sm:text-4xl" aria-hidden="true">
            {icon}
          </span>
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
        </div>
        <p className={`mt-5 max-w-[75ch] leading-relaxed text-slate-300 sm:line-clamp-none sm:text-lg ${open ? '' : 'line-clamp-3'}`} data-testid="tool-answer">
          {answer}
        </p>
        {!open && (
          <button type="button" onClick={() => setOpen(true)} className="py-1 font-semibold text-white underline decoration-white/40 underline-offset-4 sm:hidden">
            Read more
          </button>
        )}
        <ul className="mt-3 flex flex-wrap gap-1.5 text-xs font-medium sm:mt-5 sm:gap-2 sm:text-sm" data-testid="processing-badge">
          {badges.map((badge) => (
            <li key={badge} className="flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 sm:px-3 py-1 text-white ring-1 ring-white/15">
              <span className="h-1.5 w-1.5 rounded-full bg-signal" aria-hidden="true" />
              {badge}
            </li>
          ))}
        </ul>
      </Container>
    </header>
  );
}

const stepColors = ['bg-blue-700 text-white', 'bg-signal text-slate-950', 'bg-orange-400 text-slate-950', 'bg-emerald-600 text-white'];

export function ToolHeading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="mb-6 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
      {children}
    </h2>
  );
}

/** The ids are the addresses that the HowTo data for search engines points to. */
export function HowToSteps({ name, steps }: { name: string; steps: string[] }) {
  return (
    <section aria-labelledby="how-to-heading">
      <ToolHeading id="how-to-heading">How to use the {name}</ToolHeading>
      <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {steps.map((step, i) => (
          <li key={step} id={`how-to-step-${i + 1}`} className="rise scroll-mt-24 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
            <span className={`flex h-10 w-10 items-center justify-center rounded-full font-display text-lg font-semibold ${stepColors[i % stepColors.length]}`} aria-hidden="true">
              {i + 1}
            </span>
            <span className="mt-3 block leading-relaxed text-slate-700">{step}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function RelatedTools({ title, tools }: { title: string; tools: { to: string; icon: string; name: string; summary: string }[] }) {
  return (
    <section aria-labelledby="related-heading">
      <ToolHeading id="related-heading">{title}</ToolHeading>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" data-testid="related-tools">
        {tools.map((tool) => (
          <li key={tool.to}>
            <Link
              to={tool.to}
              className="group flex h-full flex-col rounded-2xl bg-white p-5 ring-1 ring-slate-200 transition-shadow hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-2xl" aria-hidden="true">
                {tool.icon}
              </span>
              <span className="mt-4 block font-display text-lg font-semibold text-slate-900 group-hover:text-blue-700">{tool.name}</span>
              <span className="mt-1 line-clamp-3 text-sm text-slate-600">{tool.summary}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ToolNote({ privacy, children }: { privacy: string; children: ReactNode }) {
  return (
    <footer className="border-t border-slate-200 pt-6 text-sm text-slate-600" data-testid="tool-meta">
      <p>
        <strong className="text-slate-900">Privacy:</strong> {privacy}
      </p>
      <p className="mt-2">{children}</p>
    </footer>
  );
}
