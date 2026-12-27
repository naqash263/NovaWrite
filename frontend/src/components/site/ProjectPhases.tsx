// The nine steps of a project in three parts, on a dark ground. Used on the home and About pages.
import { Compass, Hammer, Rocket } from 'lucide-react';
import { aboutPhases } from '../../data/about';
import { IconTile } from './visual';

const phaseIcons = [Compass, Hammer, Rocket];

export function ProjectPhases() {
  return (
    <ol className="grid gap-5 lg:grid-cols-3">
      {aboutPhases.map((phase, i) => (
        <li key={phase.title} className="rise flex flex-col rounded-2xl bg-white/[0.06] p-6 ring-1 ring-white/15">
          <div className="flex items-center gap-4">
            <IconTile icon={phaseIcons[i]} tone={i} />
            <h3 className="font-display text-2xl font-semibold">{phase.title}</h3>
          </div>
          <ol start={i * 3 + 1} className="mt-6 space-y-4">
            {phase.steps.map(([step, text], n) => (
              <li key={step} className="grid grid-cols-[1.75rem_1fr] gap-x-2">
                <span className="font-display text-lg font-semibold text-signal" aria-hidden="true">{i * 3 + n + 1}</span>
                <div>
                  <h4 className="font-semibold leading-7">{step}</h4>
                  <p className="text-slate-300">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-auto pt-6">
            <span className="block border-t border-white/15 pt-4 text-slate-200">
              <strong className="text-signal">You get:</strong> {phase.result}
            </span>
          </p>
        </li>
      ))}
    </ol>
  );
}
