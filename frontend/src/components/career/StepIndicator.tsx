import { useEffect, useRef } from 'react';

/** Wrapping step indicator for the multi-step career tools (never overflows at phone width). */
export default function StepIndicator({ steps, current }: { steps: string[]; current: number }) {
  const index = Math.min(Math.max(current, 0), steps.length - 1);
  const nav = useRef<HTMLElement>(null);
  const shown = useRef(index);

  // A new step starts at its top: on a phone the visitor would otherwise stay at the bottom of the old one.
  useEffect(() => {
    if (shown.current === index) return;
    shown.current = index;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    nav.current?.focus({ preventScroll: true });
    nav.current?.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  }, [index]);

  return (
    <nav ref={nav} tabIndex={-1} aria-label={`Progress: step ${index + 1} of ${steps.length}, ${steps[index]}`} className="mb-6 scroll-mt-28 focus:outline-none">
      <ol className="flex flex-wrap items-center gap-2">
        {steps.map((title, i) => (
          <li key={title} className="flex items-center gap-2" aria-current={i === index ? 'step' : undefined}>
            <span
              className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-xs font-medium sm:h-8 sm:w-8 sm:text-sm ${
                i <= index ? 'bg-blue-700 text-white' : 'bg-slate-300 text-slate-600'
              }`}
            >
              {i + 1}
              <span className="sr-only">. {title}</span>
            </span>
            <span className={`hidden text-sm md:inline ${i === index ? 'font-semibold text-blue-700' : 'text-slate-600'}`} aria-hidden="true">
              {title}
            </span>
            {i < steps.length - 1 && <span aria-hidden="true" className={`h-0.5 w-4 sm:w-6 ${i < index ? 'bg-blue-700' : 'bg-slate-300'}`} />}
          </li>
        ))}
      </ol>
      <p className="mt-2 text-sm text-slate-600 md:hidden" data-testid="step-label">
        Step {index + 1} of {steps.length}: <span className="font-medium text-slate-900">{steps[index]}</span>
      </p>
    </nav>
  );
}
