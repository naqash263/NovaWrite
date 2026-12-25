import { dimensions, starText, stock, stockText } from './guide-data';
import { whenVisitorIsActive } from './lazy3d';
import type { GuideName, GuideScene } from './scene-guide';

/** What the reader can do in each scene, and the words that go with it. */
const guides: Record<GuideName, { start: number; say: (value: number) => string; controls: (set: (value: number) => void) => HTMLElement }> = {
  star: {
    start: -1,
    say: starText,
    controls(set) {
      const row = document.createElement('div');
      row.className = 'scene-buttons';
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', 'Filter the example');
      ['All orders', ...dimensions.map((d) => `${d.name}: ${d.pick}`)].forEach((label, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.setAttribute('aria-pressed', String(i === 0));
        button.addEventListener('click', () => {
          row.querySelectorAll('button').forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
          set(i - 1);
        });
        row.append(button);
      });
      return row;
    },
  },
  stock: {
    start: 0,
    say: stockText,
    controls(set) {
      const label = document.createElement('label');
      label.className = 'scene-days';
      const input = document.createElement('input');
      Object.assign(input, { type: 'range', min: '0', max: String(stock.lastDay), step: '1', value: '0' });
      input.addEventListener('input', () => {
        input.setAttribute('aria-valuetext', stockText(input.valueAsNumber));
        set(input.valueAsNumber);
      });
      label.append('Move through the days', input);
      const legend = document.createElement('ul');
      legend.className = 'legend';
      legend.setAttribute('role', 'list');
      legend.setAttribute('aria-label', `Each crate is ${stock.perDay} units, one day of sales`);
      ([['#d6eaec', 'Before you order'], ['#3fa3aa', 'Used while you wait'], ['#ffbe3d', 'Reserve']] as const).forEach(([color, text]) => {
        const item = document.createElement('li');
        item.style.setProperty('--c', color);
        item.textContent = text;
        legend.append(item);
      });
      const box = document.createElement('div');
      box.append(label, legend);
      return box;
    },
  },
};

const canDraw = () => 'WebGL2RenderingContext' in window;

/**
 * Gives every diagram marked with data-scene a 3D version. The flat diagram is the content and stays
 * in the page for screen readers and as the fallback. Wide screens with a graphics chip get 3D as the
 * diagram comes near; everyone else can ask for it with the button. Returns the clean-up.
 */
export function addGuideScenes(article: HTMLElement): () => void {
  const undo: (() => void)[] = [];
  if (!canDraw()) return () => {};

  article.querySelectorAll<HTMLElement>('figure.guide[data-scene]').forEach((figure) => {
    const name = figure.dataset.scene as GuideName;
    const guide = guides[name];
    const caption = figure.querySelector('figcaption');
    if (!guide || !caption) return;

    let scene: GuideScene | undefined;
    let stage: HTMLElement | undefined;
    let run = 0;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'scene-toggle';
    toggle.textContent = 'Show in 3D';
    caption.after(toggle);

    const close = () => {
      run++;
      scene?.dispose();
      scene = undefined;
      stage?.remove();
      stage = undefined;
      figure.classList.remove('in-3d');
      toggle.disabled = false;
      toggle.textContent = 'Show in 3D';
    };
    const fail = () => {
      close();
      toggle.remove();
    };
    const open = async () => {
      if (stage) return;
      const mine = ++run;
      toggle.disabled = true;
      toggle.textContent = 'Loading 3D…';
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      const says = document.createElement('p');
      says.className = 'scene-says';
      says.setAttribute('aria-live', 'polite');
      says.textContent = guide.say(guide.start);
      stage = document.createElement('div');
      stage.className = 'scene';
      stage.dataset.name = name;
      stage.append(
        canvas,
        guide.controls((value) => {
          says.textContent = guide.say(value);
          scene?.set(value);
        }),
        says,
      );
      try {
        const { createGuideScene } = await import('./scene-guide');
        if (mine !== run) return;
        toggle.after(stage);
        const made = await createGuideScene(canvas, name, fail);
        if (mine !== run) return made.dispose();
        scene = made;
        figure.classList.add('in-3d');
        toggle.disabled = false;
        toggle.textContent = 'Show the flat diagram';
        const watcher = new IntersectionObserver(([entry]) => made.setVisible(entry.isIntersecting), { rootMargin: '100px' });
        watcher.observe(canvas);
        undo.push(() => watcher.disconnect());
      } catch {
        // No WebGL or a failed download: the flat diagram stays
        if (mine === run) fail();
      }
    };
    toggle.addEventListener('click', () => (scene ? close() : void open()));

    // Opened while it is still below the screen, so nothing jumps under the reader's eyes
    let near: IntersectionObserver | undefined;
    const disarm = window.matchMedia('(min-width: 1024px)').matches
      ? whenVisitorIsActive(() => {
          near = new IntersectionObserver(
            ([entry]) => {
              if (!entry.isIntersecting) return;
              near?.disconnect();
              if (entry.boundingClientRect.top > window.innerHeight) void open();
            },
            { rootMargin: '0px 0px 900px' },
          );
          near.observe(figure);
        })
      : () => {};
    undo.push(() => {
      disarm();
      near?.disconnect();
      close();
      toggle.remove();
    });
  });
  return () => undo.forEach((step) => step());
}
