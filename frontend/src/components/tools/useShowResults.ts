import { useEffect, useRef } from 'react';

/** Scrolls the results into view when files are added: on a phone they start below the screen. */
export function useShowResults(count: number) {
  const ref = useRef<HTMLDivElement>(null);
  const before = useRef(0);
  useEffect(() => {
    if (count > before.current) {
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      ref.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
    }
    before.current = count;
  }, [count]);
  return ref;
}
