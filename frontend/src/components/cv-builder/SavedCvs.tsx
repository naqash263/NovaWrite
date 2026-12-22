import { useId, useState } from 'react';

const KEY = 'cv-builder-saved-cvs';
const LIMIT = 20;

interface SavedCv {
  id: string;
  name: string;
  savedAt: string;
  /** The same JSON as "Save backup", so both are checked by parseBackup when opened. */
  cv: string;
}

const read = (): SavedCv[] => {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter((c): c is SavedCv => Boolean(c) && ['id', 'name', 'savedAt', 'cv'].every((k) => typeof (c as Record<string, unknown>)[k] === 'string')) : [];
  } catch {
    return [];
  }
};

/** Named copies of the CV, for example one per job, kept in this browser. */
export default function SavedCvs({ hideWhenEmpty, suggestedName, currentCv, onOpen }: { hideWhenEmpty?: boolean; suggestedName: string; currentCv: () => string; onOpen: (cv: string) => string }) {
  const id = useId();
  const [saved, setSaved] = useState(read);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [previous, setPrevious] = useState<string | null>(null);

  const store = (next: SavedCv[], done: string) => {
    setError('');
    setMessage('');
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      setError('This browser has no room for another copy. Delete one, use a smaller photo, or use "Save backup (.json)" instead.');
      return;
    }
    setSaved(next);
    setMessage(done);
  };

  const saveNew = () => {
    const title = (name.trim() || suggestedName.trim() || 'My CV').slice(0, 80);
    if (saved.length >= LIMIT) {
      setError(`You can keep up to ${LIMIT} copies. Delete one first.`);
      return;
    }
    store([{ id: `${Date.now()}`, name: title, savedAt: new Date().toISOString(), cv: currentCv() }, ...saved], `Saved a copy as "${title}".`);
    setName('');
    setPrevious(null);
  };

  const open = (cv: string, done: string, undo: string | null) => {
    setMessage('');
    const failed = onOpen(cv);
    setError(failed);
    if (failed) return;
    setPrevious(undo);
    setMessage(done);
  };

  if (hideWhenEmpty && saved.length === 0) return null;

  const button = 'rounded border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50';

  return (
    <details className="mx-3 mt-3 rounded-lg border border-gray-200 bg-gray-50 p-3 sm:mx-4 md:mx-6" data-testid="saved-cvs">
      <summary className="cursor-pointer text-sm font-semibold text-gray-800">Saved CVs for different jobs ({saved.length})</summary>
      <p className="mt-2 text-xs text-gray-600">Save a copy, then tailor it for another job. Copies stay in this browser only and are not uploaded.</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <label htmlFor={`${id}-name`} className="sr-only">
          Name for this copy
        </label>
        <input
          id={`${id}-name`}
          type="text"
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={suggestedName || 'e.g., Project Manager at Emaar'}
          className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
        />
        <button type="button" onClick={saveNew} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          Save a copy
        </button>
      </div>
      <div aria-live="polite">
        {message && (
          <p className="mt-2 text-sm text-green-800">
            {message}{' '}
            {previous && (
              <button type="button" onClick={() => open(previous, 'Went back to the CV you had before.', null)} className="font-medium text-blue-700 underline">
                Undo
              </button>
            )}
          </p>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
      {saved.length > 0 && (
        <ul className="mt-3 divide-y divide-gray-200">
          {saved.map((cv) => (
            <li key={cv.id} className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:justify-between">
              <span className="min-w-0 break-words text-sm text-gray-900">
                {cv.name} <span className="text-xs text-gray-500">saved {new Date(cv.savedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              </span>
              <span className="flex shrink-0 gap-2">
                <button type="button" aria-label={`Open ${cv.name}`} onClick={() => open(cv.cv, `Opened "${cv.name}".`, currentCv())} className={button}>
                  Open
                </button>
                <button
                  type="button"
                  aria-label={`Replace ${cv.name} with the current CV`}
                  onClick={() => {
                    setPrevious(null);
                    store(saved.map((c) => (c.id === cv.id ? { ...c, cv: currentCv(), savedAt: new Date().toISOString() } : c)), `Updated "${cv.name}".`);
                  }}
                  className={button}
                >
                  Update
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${cv.name}`}
                  onClick={() => {
                    setPrevious(null);
                    store(saved.filter((c) => c.id !== cv.id), `Deleted "${cv.name}".`);
                  }}
                  className={`${button} text-red-700`}
                >
                  Delete
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
