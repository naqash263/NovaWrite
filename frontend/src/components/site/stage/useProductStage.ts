import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { stageProducts } from './products';
import type { StageScene } from './scene';
import { whenVisitorIsActive } from './lazy3d';

const BACKGROUND = '#082026';

/**
 * Hero picture of the live products. The still images are the page's real content and load first;
 * a 3D version replaces them once the visitor moves or, on wide screens, after a quiet moment, so it
 * never competes with the first view.
 */
export function useProductStage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<StageScene | null>(null);
  const navigate = useNavigate();
  const go = useRef(navigate);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    go.current = navigate;
  }, [navigate]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let cancelled = false;
    let watcher: IntersectionObserver | undefined;

    const stop = () => {
      scene.current?.dispose();
      scene.current = null;
      setReady(false);
    };
    const start = async () => {
      if (cancelled) return;
      try {
        const { createStageScene } = await import('./scene');
        if (cancelled) return;
        const created = await createStageScene(element, {
          products: stageProducts,
          background: BACKGROUND,
          onFocus: setActive,
          onOpen: (i) => go.current(stageProducts[i].to),
          onTooSlow: stop,
        });
        if (cancelled) return created.dispose();
        scene.current = created;
        watcher = new IntersectionObserver(([entry]) => created.setVisible(entry.isIntersecting), { rootMargin: '100px' });
        watcher.observe(element);
        setReady(true);
      } catch {
        // No WebGL, a software renderer or a failed download: the pictures stay
      }
    };
    const disarm = whenVisitorIsActive(start);

    return () => {
      cancelled = true;
      disarm();
      watcher?.disconnect();
      stop();
    };
  }, []);

  return {
    canvas,
    ready,
    active,
    playing,
    show(index: number) {
      scene.current?.focus(index);
      setActive(index);
    },
    toggle() {
      scene.current?.setPlaying(!playing);
      setPlaying(!playing);
    },
  };
}

export type Stage = ReturnType<typeof useProductStage>;
