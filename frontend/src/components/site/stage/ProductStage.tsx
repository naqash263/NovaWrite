import { Link } from 'react-router-dom';
import { heroPicture, stageProducts } from './products';
import type { Stage } from './useProductStage';

export function ProductStage({ stage }: { stage: Stage }) {
  const { canvas, ready, active, playing, toggle } = stage;
  const still = `transition-opacity duration-700 ${ready ? 'opacity-0' : ''}`;
  return (
    <div className="relative lg:h-[560px]" data-testid="product-stage" data-scene={ready ? 'on' : 'off'}>
      <div className={`${still} relative mx-auto w-full max-w-[560px] pb-10 pl-6 pr-2 sm:pl-14 lg:top-1/2 lg:-translate-y-1/2`} data-testid="hero-products">
        <img
          {...heroPicture}
          alt="CloudPOS4U restaurant order screen on a counter terminal"
          width={1200}
          height={751}
          fetchPriority="high"
          className="w-full rounded-xl"
        />
        <img
          src="/images/case-studies/zakifi-home.webp"
          srcSet="/images/case-studies/zakifi-home-270.webp 270w, /images/case-studies/zakifi-home.webp 540w"
          sizes="(min-width: 600px) 160px, 28vw"
          alt="Zakifi budget app home screen on a phone"
          width={540}
          height={1169}
          className="absolute -bottom-2 left-0 w-[29%] rounded-[1.4rem] border-[5px] border-slate-900 sm:left-2"
        />
        <img
          src="/images/case-studies/socialai-strip.webp"
          srcSet="/images/case-studies/socialai-strip-480.webp 480w, /images/case-studies/socialai-strip.webp 1200w"
          sizes="(min-width: 600px) 290px, 55vw"
          alt="SocialAI Prompter script strip on top of a video call"
          width={1200}
          height={750}
          className="relative -mt-6 ml-auto w-[62%] rounded-lg border-4 border-slate-950"
        />
      </div>
      {/* Same products as the pictures and the links below, so it adds nothing for screen readers */}
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={`stage-canvas absolute inset-y-0 -left-5 h-full w-[calc(100%+2.5rem)] cursor-grab touch-pan-y transition-opacity duration-700 active:cursor-grabbing lg:-left-24 lg:w-[calc(100%+13rem)] ${ready ? '' : 'pointer-events-none opacity-0'}`}
      />
      {ready && (
        <div className="absolute inset-x-0 -bottom-2 flex items-center justify-center gap-3 lg:bottom-1">
          <Link to={stageProducts[active].to} className="rounded-full bg-white/10 px-4 py-2 font-semibold text-white backdrop-blur-sm hover:bg-white hover:text-slate-950">
            {stageProducts[active].name}
          </Link>
          <button type="button" onClick={toggle} aria-label={playing ? 'Pause the product tour' : 'Play the product tour'} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white hover:text-slate-950">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
              <path d={playing ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : 'M8 5l11 7-11 7z'} />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}

/** Links to every live product. Pointing at one brings it to the front of the stage. */
export function ProductStrip({ stage }: { stage: Stage }) {
  return (
    <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-5">
      {stageProducts.map((p, i) => (
        <li key={p.name}>
          <Link
            to={p.to}
            onPointerEnter={(e) => e.pointerType === 'mouse' && stage.show(i)}
            onFocus={() => stage.show(i)}
            className={`group block border-t-2 py-4 transition-colors ${stage.ready && stage.active === i ? 'border-signal' : 'border-white/15 hover:border-signal'}`}
          >
            <span className="block font-semibold group-hover:text-signal">{p.name}</span>
            <span className="block text-sm text-slate-400">{p.where}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
