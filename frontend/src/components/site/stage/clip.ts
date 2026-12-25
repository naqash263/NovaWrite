/** Clips in public/clips: NAME-wide and NAME-tall as mp4, webm and webp. The words say what a viewer sees. */
const clips: Record<string, { wide: [number, number]; tall: [number, number] }> = {
  'gateway-flow': { wide: [1200, 676], tall: [720, 960] },
};

/**
 * Shows an animated version of every diagram marked with data-clip. The flat diagram is the content: it stays for
 * screen readers, for search and when the clip cannot play. Nothing loads before the reader comes near, and the clip
 * starts by itself only where motion and data are welcome. Returns the clean-up.
 */
export function addClips(article: HTMLElement): () => void {
  const undo: (() => void)[] = [];
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches || !!connection?.saveData;

  article.querySelectorAll<HTMLElement>('figure.guide[data-clip]').forEach((figure) => {
    const name = figure.dataset.clip ?? '';
    const clip = Object.hasOwn(clips, name) ? clips[name] : undefined;
    const caption = figure.querySelector('figcaption');
    if (!clip || !caption) return;
    const shape = window.matchMedia('(min-width: 640px)').matches ? 'wide' : 'tall';
    const [width, height] = clip[shape];

    const video = document.createElement('video');
    Object.assign(video, { width, height, muted: true, loop: true, playsInline: true, preload: 'none' });
    video.setAttribute('aria-hidden', 'true');
    video.tabIndex = -1;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'clip-button';
    const label = () => {
      button.textContent = video.paused ? 'Play' : 'Pause';
      button.setAttribute('aria-label', `${button.textContent} the animation`);
    };
    label();
    const box = document.createElement('div');
    box.className = 'clip';
    box.append(video, button);
    caption.after(box);
    figure.classList.add('has-clip');

    const remove = () => {
      box.remove();
      figure.classList.remove('has-clip');
    };
    // The reader's own choice counts from the first press on
    let wanted = !calm;
    const play = () => video.play().catch(label);
    button.addEventListener('click', () => {
      wanted = video.paused;
      if (wanted) void play();
      else video.pause();
    });
    ['play', 'pause'].forEach((type) => video.addEventListener(type, label));

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        video.poster = `/clips/${name}-${shape}.webp`;
        (['mp4', 'webm'] as const).forEach((type) => {
          const source = document.createElement('source');
          source.src = `/clips/${name}-${shape}.${type}`;
          source.type = `video/${type}`;
          // After the last kind has failed there is nothing to show
          if (type === 'webm') source.addEventListener('error', remove);
          video.append(source);
        });
      },
      { rootMargin: '500px' },
    );
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) video.pause();
      else if (wanted) void play();
    }, { threshold: 0.4 });
    near.observe(box);
    seen.observe(box);
    undo.push(() => {
      near.disconnect();
      seen.disconnect();
      video.pause();
      remove();
    });
  });
  return () => undo.forEach((step) => step());
}
