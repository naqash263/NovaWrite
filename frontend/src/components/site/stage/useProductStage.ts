import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { stageProducts } from './products';
import type { StageScene } from './scene';

const BACKGROUND = '#082026';

/** 3D is an extra: skip it where it would cost the visitor data, battery or comfort. */
function wants3d() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return (
    'WebGL2RenderingContext' in window &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
    !connection?.saveData &&
    !/2g|3g/.test(connection?.effectiveType ?? '') &&
    hasGraphicsChip()
  );
}

/** Checked before downloading Three.js: drawn by the processor, the stage would only slow the page. */
function hasGraphicsChip() {
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

/** Without a touch, scroll or mouse move, the stage appears this long after the page has loaded. */
const QUIET_START = 3500;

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
    let idle = 0;
    let watcher: IntersectionObserver | undefined;

    const stop = () => {
      scene.current?.dispose();
      scene.current = null;
      setReady(false);
    };
    const start = async () => {
      if (cancelled || !wants3d()) return;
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
    const whenIdle = () => {
      if (cancelled) return;
      if ('requestIdleCallback' in window) idle = window.requestIdleCallback(start, { timeout: 3000 });
      else start();
    };

    let timer = 0;
    const wakeups = ['pointermove', 'pointerdown', 'touchstart', 'scroll', 'keydown'] as const;
    const wake = () => {
      sleep();
      whenIdle();
    };
    const sleep = () => {
      clearTimeout(timer);
      wakeups.forEach((type) => window.removeEventListener(type, wake));
    };
    const arm = () => {
      if (cancelled) return;
      wakeups.forEach((type) => window.addEventListener(type, wake, { passive: true }));
      // Phones wait for the visitor, to save data and battery
      if (window.matchMedia('(min-width: 1024px)').matches) timer = window.setTimeout(wake, QUIET_START);
    };
    if (document.readyState === 'complete') arm();
    else window.addEventListener('load', arm, { once: true });

    return () => {
      cancelled = true;
      if (idle) window.cancelIdleCallback?.(idle);
      window.removeEventListener('load', arm);
      sleep();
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
