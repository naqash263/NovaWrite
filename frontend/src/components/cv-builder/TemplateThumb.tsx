import { useEffect, useMemo, useRef, useState } from 'react';
import { renderTemplateHtml, type CvTemplateLike, type CvTemplateStyle } from './cv-render';
import type { CVData } from './cv-form';

const PAGE_WIDTH = 640;

/** A small picture of the template with real content. The sandboxed frame (no scripts) keeps each template's CSS to itself. */
export default function TemplateThumb({ template, data, style }: { template: CvTemplateLike; data: CVData; style: CvTemplateStyle }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const html = useMemo(() => `<!doctype html><html><body style="margin:0;overflow:hidden;background:#fff">${renderTemplateHtml(data, style, template)}</body></html>`, [template, data, style]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const scale = width / PAGE_WIDTH;
  return (
    <div ref={box} aria-hidden="true" className="pointer-events-none h-full w-full overflow-hidden bg-white">
      {width > 0 && <iframe title="" tabIndex={-1} sandbox="allow-same-origin" loading="lazy" srcDoc={html} style={{ width: PAGE_WIDTH, height: (PAGE_WIDTH * 4) / 3, border: 0, transform: `scale(${scale})`, transformOrigin: '0 0' }} />}
    </div>
  );
}
