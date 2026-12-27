// Services on the home page: four picture panels, each with its own service links.
// The pictures are drawn in HTML and move only as the visitor scrolls them into view.
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { serviceGroups, services, type ServiceGroup } from '../../data/services';
import { ArrowRight, ServiceIcon } from './ui';

const shot = (name: string) => `/images/case-studies/${name}.webp`;

function Phone({ src, className = '' }: { src: string; className?: string }) {
  return <img src={shot(src)} alt="" width={540} height={1169} loading="lazy" decoding="async" className={`absolute rounded-[1.1rem] border-4 border-slate-950 ${className}`} />;
}

function BuildArt() {
  return (
    <>
      <div className="part-left absolute left-[5%] top-10 w-[88%] sm:left-[6%] sm:w-[66%] overflow-hidden rounded-t-xl bg-white shadow-2xl">
        <div className="flex gap-1.5 bg-slate-900 px-3 py-2.5">
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-2 w-2 rounded-full bg-white/35" />
          ))}
        </div>
        <img src={shot('timetotime-home')} alt="" width={1200} height={675} loading="lazy" decoding="async" className="w-full" />
      </div>
      <Phone src="zakifi-home-270" className="part-up right-[27%] top-24 w-[25%] sm:right-[21%] sm:top-16 sm:w-[19%] shadow-2xl" />
      <Phone src="zakifi-kids-map" className="part-up right-[5%] top-32 w-[25%] sm:right-[4%] sm:top-28 sm:w-[19%] shadow-2xl [animation-range:entry_30%_entry_110%]" />
    </>
  );
}

function AiArt() {
  const bubble = 'part-up max-w-[78%] rounded-2xl px-4 py-2.5 text-[0.95rem] leading-snug';
  return (
    <div className="absolute inset-x-6 bottom-6 top-8 flex flex-col justify-end gap-2.5 sm:inset-x-10">
      <p className={`${bubble} self-end rounded-br-sm bg-[#1f7a5a] text-white`}>Two chicken shawarma, one no garlic please</p>
      <p className={`${bubble} self-start rounded-bl-sm bg-white text-slate-900 [animation-range:entry_20%_entry_100%]`}>Got it. Pickup or delivery?</p>
      <p className={`${bubble} self-end rounded-br-sm bg-[#1f7a5a] text-white [animation-range:entry_40%_entry_120%]`}>Delivery</p>
      <p className={`${bubble} flex items-center gap-2 self-start rounded-bl-sm bg-signal font-semibold text-slate-950 [animation-range:entry_60%_entry_140%]`}>
        <ServiceIcon icon="qa" className="h-5 w-5 flex-none" /> Order ready for staff to check
      </p>
    </div>
  );
}

function GrowArt() {
  return (
    <div className="absolute inset-x-6 bottom-0 top-8 sm:inset-x-10">
      <div className="flex items-center gap-3 rounded-full bg-white px-5 py-3 text-slate-700 shadow-lg">
        <ServiceIcon icon="aisearch" className="h-5 w-5 flex-none text-blue-700" /> best shop near me
      </div>
      <div className="part-up mt-4 rounded-xl bg-white p-4 shadow-lg">
        <p className="font-semibold text-blue-700">Your business</p>
        <span className="mt-2 block h-2 w-11/12 rounded-full bg-slate-200" />
        <span className="mt-2 block h-2 w-8/12 rounded-full bg-slate-200" />
      </div>
      <svg viewBox="0 0 400 130" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[42%] w-full" fill="none">
        <path d="M0 118C60 112 90 96 140 92S220 70 262 56 340 22 400 8V130H0Z" fill="#082026" fillOpacity=".14" />
        <path className="part-draw" pathLength={1} d="M0 118C60 112 90 96 140 92S220 70 262 56 340 22 400 8" stroke="#082026" strokeWidth="4" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function RunArt() {
  return (
    <div className="absolute inset-0">
      <img src={shot('cloudpos4u-kitchen-display')} alt="" width={1200} height={751} loading="lazy" decoding="async" className="h-full w-full object-cover" />
      <ul className="absolute bottom-6 left-6 space-y-2.5 rounded-xl bg-white p-5 font-medium text-slate-900 shadow-2xl sm:left-10">
        {['Order reaches the kitchen', 'Payment recorded', 'Stock updated'].map((label, i) => (
          <li key={label} className="flex items-center gap-3">
            <svg viewBox="0 0 24 24" className="h-6 w-6 flex-none rounded-full bg-emerald-700 text-white" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
              <path className="part-draw" pathLength={1} d="M7 12.5l3.4 3.4L17 9" style={{ animationRange: `entry ${20 + i * 25}% entry ${90 + i * 25}%` }} />
            </svg>
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}

const panels: Record<ServiceGroup, { art: ReactNode; ground: string; span: string }> = {
  build: { art: <BuildArt />, ground: 'bg-blue-700', span: 'lg:col-span-7' },
  ai: { art: <AiArt />, ground: 'bg-slate-950', span: 'lg:col-span-5' },
  grow: { art: <GrowArt />, ground: 'bg-signal', span: 'lg:col-span-5' },
  run: { art: <RunArt />, ground: 'bg-slate-900', span: 'lg:col-span-7' },
};

export function ServicePanels() {
  return (
    <div className="grid gap-x-6 gap-y-10 sm:gap-y-14 lg:grid-cols-12">
      {serviceGroups.map((group) => {
        const { art, ground, span } = panels[group.id];
        return (
          <div key={group.id} className={span}>
            <div aria-hidden="true" className={`relative h-[290px] overflow-hidden rounded-2xl sm:h-[340px] ${ground}`}>
              {art}
            </div>
            <h3 className="mt-5 font-display text-2xl sm:text-3xl font-semibold text-slate-900">{group.title}</h3>
            <p className="mt-1 text-slate-600">{group.text}</p>
            <ul className={`mt-4 grid gap-x-8 sm:grid-cols-2 ${span.endsWith('5') ? 'lg:grid-cols-1' : ''}`}>
              {services
                .filter((s) => s.group === group.id)
                .map((s) => (
                  <li key={s.slug}>
                    <Link to={`/services/${s.slug}`} data-testid="service-card" className="group flex items-center gap-3 border-t border-slate-200 py-3.5 font-semibold text-slate-900 hover:text-blue-700">
                      <ServiceIcon icon={s.icon} className="h-5 w-5 flex-none text-blue-700" />
                      <span className="flex-1">{s.name}</span>
                      <ArrowRight className="h-4 w-4 flex-none text-slate-400 group-hover:text-blue-700" />
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
