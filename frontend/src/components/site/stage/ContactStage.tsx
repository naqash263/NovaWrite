import { useEffect, useRef, useState } from 'react';
import { whenVisitorIsActive } from './lazy3d';
import type { ContactScene, Need } from './scene-contact';

export interface FormProgress {
  need: Need | '';
  done: number;
  sent: boolean;
}

/** 3D picture beside the contact form. It repeats what the form already says, so it is decoration for screen readers. */
export default function ContactStage({ need, done, sent }: FormProgress) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ContactScene | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    // Shown beside the form on wide screens only; phones get the form at once
    if (!element || !window.matchMedia('(min-width: 1024px)').matches) return;
    let cancelled = false;
    let watcher: IntersectionObserver | undefined;
    const stop = () => {
      scene.current?.dispose();
      scene.current = null;
      setReady(false);
    };
    const disarm = whenVisitorIsActive(async () => {
      try {
        const { createContactScene } = await import('./scene-contact');
        if (cancelled) return;
        const created = await createContactScene(element, stop);
        if (cancelled) return created.dispose();
        scene.current = created;
        watcher = new IntersectionObserver(([entry]) => created.setVisible(entry.isIntersecting), { rootMargin: '100px' });
        watcher.observe(element);
        setReady(true);
      } catch {
        // No WebGL or a failed download: the picture stays
      }
    });
    return () => {
      cancelled = true;
      disarm();
      watcher?.disconnect();
      stop();
    };
  }, []);

  useEffect(() => {
    scene.current?.setNeed(need);
  }, [need, ready]);
  useEffect(() => {
    scene.current?.setProgress(done);
  }, [done, ready]);
  useEffect(() => {
    if (sent) scene.current?.send();
  }, [sent, ready]);

  return (
    <div className="relative hidden h-[330px] lg:block" aria-hidden="true" data-testid="contact-stage" data-scene={ready ? 'on' : 'off'}>
      <img src="/images/contact-envelope.webp" alt="" width={1040} height={720} loading="lazy" decoding="async" className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-700 ${ready ? 'opacity-0' : ''}`} />
      <canvas ref={canvas} className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? '' : 'opacity-0'}`} />
    </div>
  );
}
