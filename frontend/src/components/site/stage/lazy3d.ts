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

/** Checked before downloading Three.js: drawn by the processor, a scene would only slow the page. */
function hasGraphicsChip() {
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

/** Without a touch, scroll or mouse move, 3D appears this long after the page has loaded. */
const QUIET_START = 3500;

/**
 * Calls `start` once the page has loaded and the visitor moves, or after a quiet moment on wide
 * screens. Phones always wait for the visitor. Never calls it where 3D is not worth its cost.
 */
export function whenVisitorIsActive(start: () => void): () => void {
  const wakeups = ['pointermove', 'pointerdown', 'touchstart', 'scroll', 'keydown'] as const;
  let timer = 0;
  let idle = 0;
  const sleep = () => {
    clearTimeout(timer);
    wakeups.forEach((type) => window.removeEventListener(type, wake));
  };
  const begin = () => {
    if (wants3d()) start();
  };
  const wake = () => {
    sleep();
    if ('requestIdleCallback' in window) idle = window.requestIdleCallback(begin, { timeout: 3000 });
    else timer = setTimeout(begin) as unknown as number;
  };
  const arm = () => {
    wakeups.forEach((type) => window.addEventListener(type, wake, { passive: true }));
    if (window.matchMedia('(min-width: 1024px)').matches) timer = window.setTimeout(wake, QUIET_START);
  };
  if (document.readyState === 'complete') arm();
  else window.addEventListener('load', arm, { once: true });

  return () => {
    sleep();
    window.removeEventListener('load', arm);
    if (idle) window.cancelIdleCallback?.(idle);
  };
}
