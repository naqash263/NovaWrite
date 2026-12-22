import { useEffect, useRef } from 'react';
import { CV_STEPS } from './cv-steps';

/** Named steps: shows where you are and what is filled in, and jumps to any step. */
export default function StepBar({ current, filled, saved, onGoTo }: { current: number; filled: Set<number>; saved: boolean; onGoTo: (step: number) => void }) {
  const listRef = useRef<HTMLOListElement>(null);

  // On phones the bar scrolls sideways; keep the current step in view without moving the page.
  useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>('[aria-current="step"]');
    if (list && active) list.scrollLeft = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2;
  }, [current]);

  return (
    <nav aria-label="CV steps" className="cv-step-bar mb-4 scroll-mt-2">
      <ol ref={listRef} className="relative flex gap-1.5 overflow-x-auto pb-2">
        {CV_STEPS.map(({ step, name, optional }) => {
          const active = step === current;
          const done = filled.has(step);
          return (
            <li key={step} className="shrink-0">
              <button
                type="button"
                onClick={() => onGoTo(step)}
                aria-current={active ? 'step' : undefined}
                aria-label={`Step ${step}: ${name}${done ? ', filled in' : optional ? ', optional' : ''}`}
                className={`flex min-h-10 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  active ? 'border-blue-700 bg-blue-700 text-white' : done ? 'border-green-300 bg-green-50 text-green-900 hover:bg-green-100' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span aria-hidden="true">{done ? '✓' : step}</span>
                {name}
              </button>
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-gray-600" role="status">
        {saved ? 'Saved in this browser' : 'Saving…'}
      </p>
    </nav>
  );
}
