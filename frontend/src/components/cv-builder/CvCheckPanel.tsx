import { useId, useMemo } from 'react';
import type { CVData } from './cv-form';
import { checkCv, type CvIssue } from './cv-check';

const stepNames: Record<number, string> = { 1: 'personal details', 2: 'summary', 3: 'experience', 4: 'education', 5: 'skills' };

/** What to fix before downloading, with a button to the step where it is edited. */
export default function CvCheckPanel({ data, onGoToStep }: { data: CVData; onGoToStep: (step: number) => void }) {
  const id = useId();
  const issues = useMemo(() => checkCv(data), [data]);
  const fixes = issues.filter((i) => i.level === 'fix').length;
  const heading = !issues.length ? 'Your CV passed every check' : fixes ? `${fixes} thing${fixes === 1 ? '' : 's'} to fix before you send this CV` : 'Ready to send, with suggestions';

  const list = (items: CvIssue[]) => (
    <ul className="mt-3 space-y-2">
      {items.map((issue) => (
        <li key={issue.id} className="flex flex-col gap-1 rounded-lg bg-white p-3 text-sm text-gray-800 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <span className="min-w-0 break-words">
            <strong className={issue.level === 'fix' ? 'text-red-700' : 'text-gray-600'}>{issue.level === 'fix' ? 'Fix: ' : 'Suggestion: '}</strong>
            {issue.message}
          </span>
          <button type="button" onClick={() => onGoToStep(issue.step)} className="shrink-0 self-start rounded border border-gray-300 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-gray-50 sm:self-auto">
            Edit {stepNames[issue.step]}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <section aria-labelledby={id} data-testid="cv-check" className={`mx-auto mb-6 max-w-4xl rounded-xl border p-4 sm:p-6 ${fixes ? 'border-amber-300 bg-amber-50' : 'border-green-200 bg-green-50'}`}>
      <h3 id={id} className="text-lg font-semibold text-gray-900">
        {heading}
      </h3>
      <p className="mt-1 text-sm text-gray-700">Checked in your browser: contact details, dates, job order, numbers in your experience and skills.</p>
      {fixes > 0 && list(issues.filter((i) => i.level === 'fix'))}
      {issues.length > fixes && (
        <details className="mt-3" open={fixes === 0}>
          <summary className="cursor-pointer text-sm font-medium text-gray-800">
            {issues.length - fixes} suggestion{issues.length - fixes === 1 ? '' : 's'} to make it stronger
          </summary>
          {list(issues.filter((i) => i.level === 'improve'))}
        </details>
      )}
    </section>
  );
}
