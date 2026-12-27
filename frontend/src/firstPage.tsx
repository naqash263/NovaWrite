import { lazy, useState, type ComponentType } from 'react';

type Loader = () => Promise<{ default: ComponentType }>;

/**
 * A lazy page whose static copy already shows the top of the page (scripts/prerender.mjs, `hero`).
 * main.tsx loads its code before React takes over, so no loading spinner replaces that first view.
 */
function firstPage(load: Loader) {
  let ready: ComponentType | undefined;
  const Lazy = lazy(load);
  const preload = () => load().then((module) => void (ready = module.default));
  // Chosen once per visit to the page: switching later would mount it a second time
  function Page() {
    const [Component] = useState<ComponentType>(() => ready ?? Lazy);
    return <Component />;
  }
  return { Page, preload };
}

const workflows = firstPage(() => import('./pages/Workflows'));
const projects = firstPage(() => import('./pages/Projects'));
const services = firstPage(() => import('./pages/Services'));
const about = firstPage(() => import('./pages/About'));

const community = firstPage(() => import('./pages/community/Issues'));

export const Issues = community.Page;
export const Workflows = workflows.Page;
export const Projects = projects.Page;
export const Services = services.Page;
export const About = about.Page;

const preloads: Record<string, () => Promise<void>> = { '/workflows': workflows.preload, '/projects': projects.preload, '/services': services.preload, '/about': about.preload, '/community/issues': community.preload };

/** Resolves when the page at this address can be drawn at once; never fails, React shows errors itself. */
// eslint-disable-next-line react-refresh/only-export-components
export async function firstPageReady(pathname: string): Promise<void> {
  try {
    await preloads[pathname.replace(/\/+$/, '')]?.();
  } catch {
    /* the lazy page reports it */
  }
}
