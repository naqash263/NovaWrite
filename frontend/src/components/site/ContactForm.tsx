import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../../api/axios';
import { profile } from '../../data/profile';
import { services, type Service, type ServiceGroup } from '../../data/services';
import { trackLead } from '../../utils/analytics';
import type { FormProgress } from './stage/ContactStage';
import { ArrowRight, ServiceIcon } from './ui';
import WhatsAppLink from './WhatsAppLink';

type Need = 'website' | 'app' | 'ai' | 'marketing' | 'other';

const needs: { id: Need; label: string; icon: Service['icon'] }[] = [
  { id: 'website', label: 'Website', icon: 'web' },
  { id: 'app', label: 'Mobile app', icon: 'app' },
  { id: 'ai', label: 'AI or automation', icon: 'agent' },
  { id: 'marketing', label: 'SEO or marketing', icon: 'aisearch' },
  { id: 'other', label: 'Something else', icon: 'pm' },
];

const needByGroup: Record<ServiceGroup, Need> = { build: 'other', ai: 'ai', grow: 'marketing', run: 'other' };

/** Links from service and tool pages name a service; tick the matching choice. */
function needForTopic(topic: string): Need | '' {
  const service = services.find((s) => s.name === topic);
  if (!service) return topic ? 'other' : '';
  if (service.slug === 'web-development') return 'website';
  if (service.slug === 'app-development') return 'app';
  return needByGroup[service.group];
}

type Field = 'need' | 'message' | 'name' | 'email';
const DRAFT = 'contact_form_draft';

function check(field: Field, value: string): string {
  const text = value.trim();
  if (field === 'need') return text ? '' : 'Choose one.';
  if (field === 'message') return text.length >= 10 ? '' : 'Write a few words about what you need.';
  if (field === 'name') return text ? '' : 'Enter your name.';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) ? '' : 'Enter an email address like name@example.com.';
}

function FormField({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold text-slate-900">
        {label} {hint && <span className="font-normal text-slate-600">{hint}</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export default function ContactForm({ topic, source, onProgress }: { topic: string; source?: string; onProgress?: (progress: FormProgress) => void }) {
  const [form, setForm] = useState({ need: needForTopic(topic) as string, message: '', name: '', email: '', phone: '', website: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const [failure, setFailure] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

  // Keep an unsent message if the visitor leaves the page
  useEffect(() => {
    try {
      const { message, name, email, phone } = JSON.parse(localStorage.getItem(DRAFT) || '{}');
      setForm((f) => ({ ...f, message: message || '', name: name || '', email: email || '', phone: phone || '' }));
    } catch {
      /* storage blocked or an unreadable draft */
    }
  }, []);
  const save = (next: typeof form) => {
    setForm(next);
    try {
      localStorage.setItem(DRAFT, JSON.stringify({ message: next.message, name: next.name, email: next.email, phone: next.phone }));
    } catch {
      /* storage blocked */
    }
  };

  useEffect(() => {
    if (status === 'sent') doneRef.current?.focus();
  }, [status]);

  const done = (['need', 'message', 'name', 'email'] as Field[]).filter((f) => !check(f, form[f])).length;
  useEffect(() => {
    onProgress?.({ need: form.need as Need | '', done, sent: status === 'sent' });
  }, [onProgress, form.need, done, status]);

  const set = (field: keyof typeof form, value: string) => {
    save({ ...form, [field]: value });
    // Errors appear on leaving a field or sending, and go as soon as the value is right
    if (errors[field as Field] && !check(field as Field, value)) setErrors((e) => ({ ...e, [field]: '' }));
  };
  const leave = (field: Field) => form[field].trim() && setErrors((e) => ({ ...e, [field]: check(field, form[field]) }));

  const input = (field: Field | 'phone') => ({
    id: field,
    name: field,
    value: form[field],
    onChange: (e: { target: { value: string } }) => set(field, e.target.value),
    onBlur: () => field !== 'phone' && leave(field),
    'aria-invalid': !!errors[field as Field] || undefined,
    'aria-describedby': errors[field as Field] ? `${field}-error` : undefined,
    className: `block w-full rounded-lg border bg-white px-3.5 py-3 text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 ${errors[field as Field] ? 'border-red-600' : 'border-slate-400'}`,
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;
    const found = Object.fromEntries((['need', 'message', 'name', 'email'] as Field[]).map((f) => [f, check(f, form[f])])) as Record<Field, string>;
    setErrors(found);
    const first = (Object.keys(found) as Field[]).find((f) => found[f]);
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setStatus('sending');
    const need = needs.find((n) => n.id === form.need)!;
    const inquiry_type = need.id === 'other' && !topic ? 'other' : 'project';
    try {
      await apiClient.post(
        '/contact',
        { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() || null, subject: topic || need.label, message: form.message.trim(), inquiry_type, source, website: form.website },
        { timeout: 30000 },
      );
      trackLead('contact', { inquiry_type, lead_source: source });
      try {
        localStorage.removeItem(DRAFT);
      } catch {
        /* storage blocked */
      }
      setStatus('sent');
    } catch (error) {
      const response = (error as { response?: { status?: number; data?: { errors?: Record<string, string[]> } } }).response;
      setFailure(
        response?.status === 429
          ? 'You have sent several messages in a short time. Please wait a minute and try again.'
          : (response?.status === 422 && Object.values(response.data?.errors ?? {})[0]?.[0]) || `Your message was not sent. Please try again, or email ${profile.email}.`,
      );
      setStatus('failed');
    }
  };

  if (status === 'sent') {
    return (
      <div className="settle-fade rounded-2xl bg-white p-6 text-slate-900 shadow-2xl sm:p-9" data-testid="contact-sent">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-emerald-700 text-white" aria-hidden="true">
          <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <path className="tick" pathLength={1} d="M6 12.5l4 4L18 8" />
          </svg>
        </span>
        <h2 ref={doneRef} tabIndex={-1} className="mt-5 text-3xl font-semibold focus:outline-none">
          Your message has arrived
        </h2>
        <p className="mt-3 text-lg text-slate-700">
          Thank you, {form.name.trim()}. I will reply to <strong>{form.email.trim()}</strong>.
        </p>
        <p className="mt-2 text-lg text-slate-700">
          In a hurry?{' '}
          <WhatsAppLink topic={topic} place="contact_sent" className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-4 hover:decoration-blue-700">
            Chat on WhatsApp
          </WhatsAppLink>
        </p>
        <Link to="/case-studies" className="mt-6 inline-flex items-center gap-2 font-semibold text-blue-700 underline decoration-blue-300 underline-offset-4 hover:decoration-blue-700">
          See my work while you wait <ArrowRight />
        </Link>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate aria-label="Contact form" className="relative space-y-5 overflow-hidden rounded-2xl bg-white p-5 pt-7 text-slate-900 shadow-2xl sm:p-8 sm:pt-9">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 origin-left bg-signal transition-transform duration-500 ease-out" style={{ transform: `scaleX(${done / 4})` }} />
      <fieldset aria-describedby={errors.need ? 'need-error' : undefined}>
        <legend className="mb-2 font-semibold">What do you need?</legend>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {needs.map((n) => (
            <label
              key={n.id}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-400 px-3 py-2 text-[0.95rem] font-medium leading-tight sm:rounded-full sm:px-3.5 sm:text-base transition-colors hover:border-blue-700 has-[:checked]:border-blue-700 has-[:checked]:bg-blue-700 has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-600 has-[:focus-visible]:ring-offset-2"
            >
              <input type="radio" name="need" value={n.id} checked={form.need === n.id} onChange={() => set('need', n.id)} className="sr-only" />
              <ServiceIcon icon={n.icon} className="h-5 w-5 flex-none" />
              {n.label}
            </label>
          ))}
        </div>
        {errors.need && (
          <p id="need-error" className="mt-1.5 text-sm font-medium text-red-700">
            {errors.need}
          </p>
        )}
      </fieldset>

      <FormField id="message" label="Tell me in a few lines" error={errors.message}>
        <textarea {...input('message')} rows={4} maxLength={5000} required placeholder="For example: a website in Arabic and English for my clinic, with online booking." />
      </FormField>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id="name" label="Name" error={errors.name}>
          <input {...input('name')} type="text" autoComplete="name" maxLength={255} required />
        </FormField>
        <FormField id="email" label="Email" error={errors.email}>
          <input {...input('email')} type="email" autoComplete="email" maxLength={255} required />
        </FormField>
      </div>
      <FormField id="phone" label="WhatsApp or phone" hint="(optional)">
        <input {...input('phone')} type="tel" autoComplete="tel" maxLength={20} />
      </FormField>

      {/* People never see this field; programs that fill in everything do */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Leave this empty</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
      </div>

      <div aria-live="polite">{status === 'failed' && <p className="rounded-lg bg-red-50 px-4 py-3 font-medium text-red-800">{failure}</p>}</div>

      <button type="submit" aria-disabled={status === 'sending'} className="flex w-full items-center justify-center gap-2 rounded-lg bg-signal px-6 py-4 text-lg font-semibold text-slate-950 transition-colors hover:bg-slate-950 hover:text-white">
        {status === 'sending' ? 'Sending…' : 'Send message'} {status !== 'sending' && <ArrowRight />}
      </button>
      <p className="text-center text-sm text-slate-600">
        Only used to answer you. <Link to="/privacy-policy" className="underline underline-offset-2 hover:text-slate-900">Privacy policy</Link>
      </p>
    </form>
  );
}
