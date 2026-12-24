import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ContactForm from '../components/site/ContactForm';
import ContactStage, { type FormProgress } from '../components/site/stage/ContactStage';
import WhatsAppLink, { WhatsAppIcon } from '../components/site/WhatsAppLink';
import { Breadcrumbs, Container } from '../components/site/ui';
import { contactSteps, pageHeroes, pageMeta } from '../data/pageMeta';
import { profile } from '../data/profile';
import { breadcrumbSchema, personSchema } from '../utils/schema';
import { useSEO } from '../utils/seo';

export default function Contact() {
  // Links elsewhere come here with ?topic=…&source=… so the enquiry is pre-filled and attributed
  const [params] = useSearchParams();
  const topic = params.get('topic')?.slice(0, 120) ?? '';
  const source = params.get('source')?.slice(0, 120) || undefined;

  const [progress, setProgress] = useState<FormProgress>({ need: '', done: 0, sent: false });

  useSEO({
    title: pageMeta.contact.title,
    description: pageMeta.contact.description,
    keywords: pageMeta.contact.keywords,
    url: pageMeta.contact.path,
    jsonLd: [personSchema(), breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Contact', path: pageMeta.contact.path }])],
  });

  return (
    <div className="hero-light text-white">
      <Container className="grid gap-10 pb-16 pt-10 sm:pt-14 lg:grid-cols-[1fr_1.1fr] lg:items-start lg:gap-16 lg:pb-24">
        <div>
          <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Contact' }]} />
          <h1 className="title-xl settle max-w-[14ch]">{pageHeroes.contact.title}</h1>
          <p className="settle mt-6 max-w-[44ch] text-lg leading-relaxed text-slate-300 sm:text-xl">{pageHeroes.contact.lead}</p>
          <WhatsAppLink topic={topic} place="contact" className="mt-7 inline-flex items-center gap-2.5 rounded-lg bg-[#157a45] px-5 py-3 font-semibold text-white transition-colors hover:bg-white hover:text-slate-950">
            <WhatsAppIcon /> Chat on WhatsApp
          </WhatsAppLink>
          <ContactStage {...progress} />
          <ol className="hidden grid-cols-3 gap-5 lg:grid">
            {contactSteps.map((step, i) => (
              <li key={step} className="border-t-2 border-white/20 pt-3 font-medium leading-snug">
                <span className="mr-1.5 text-signal">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
          <p className="mt-8 hidden text-slate-300 lg:block">
            Prefer email? <a href={`mailto:${profile.email}`} className="font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">{profile.email}</a>
          </p>
        </div>
        <div>
          <ContactForm key={topic} topic={topic} source={source} onProgress={setProgress} />
          <p className="mt-6 text-center text-slate-300 lg:hidden">
            Prefer email? <a href={`mailto:${profile.email}`} className="break-all font-semibold text-white underline decoration-white/40 underline-offset-4">{profile.email}</a>
          </p>
        </div>
      </Container>
    </div>
  );
}
