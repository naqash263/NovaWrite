import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { MessageCircle, Send } from 'lucide-react';
import apiClient from '../../api/axios';
import { inputClass } from './ui';
import { apiErrorMessage } from './utils';

export interface LeadReplyItem {
  id: number;
  subject: string;
  body: string;
  created_at: string;
}

interface Person {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
}

export interface Draft {
  subject: string;
  message: string;
}

const signature = '\n\nBest regards,\nNaqash Thaheem\nhttps://naqashthaheem.com';

/** Opening lines to edit, not finished answers. */
const starters: { label: string; text: string }[] = [
  { label: 'Ask for details', text: 'Thank you for your message. Could you tell me a little more about what you need, and when you would like to start?' },
  { label: 'Suggest a call', text: 'Thank you for your message. A short call is the quickest way to understand what you need. Which day and time suit you this week?' },
  { label: 'Say no politely', text: 'Thank you for thinking of me. This is not something I can take on, so I will not take more of your time. I wish you success with it.' },
];

/** wa.me needs the country code. Local UAE numbers (05…) get theirs; anything else unclear gets no link. */
function whatsappNumber(phone: string | null): string {
  const digits = (phone ?? '').replace(/[^\d+]/g, '');
  if (/^05\d{8}$/.test(digits)) return `971${digits.slice(1)}`;
  const full = digits.replace(/^(\+|00)/, '');
  return full !== digits && /^[1-9]\d{7,14}$/.test(full) ? full : '';
}

function failureMessage(error: unknown): string {
  if (!(error as { response?: unknown })?.response) return 'The server did not answer, so the email may or may not have been sent. Look for the copy in your inbox before you send it again.';
  return apiErrorMessage(error, 'The email could not be sent. Your text is still here: try again.');
}

export function LeadReply({ lead, draft, onDraft, onSent }: { lead: Person; draft?: Draft; onDraft: (draft: Draft) => void; onSent: (reply: LeadReplyItem | null) => void }) {
  const subject = draft?.subject ?? (/^re:/i.test(lead.subject) ? lead.subject : `Re: ${lead.subject}`);
  const message = draft?.message ?? '';
  const [sentTo, setSentTo] = useState('');
  const send = useMutation({
    // Never repeat by itself: the first email may already have gone out.
    retry: false,
    mutationFn: async () => (await apiClient.post<{ reply: LeadReplyItem | null }>(`/admin/leads/${lead.id}/reply`, { subject: subject.trim(), message: message.trim() }, { timeout: 45000 })).data,
    onSuccess: ({ reply }) => {
      setSentTo(lead.email);
      onSent(reply);
    },
  });
  const whatsapp = whatsappNumber(lead.phone);
  const ready = subject.trim() !== '' && message.trim().length > 1;

  return (
    <form
      aria-label={`Reply to ${lead.name}`}
      className="space-y-3 border-t border-slate-200 pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        setSentTo('');
        if (ready && !send.isPending) send.mutate();
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-slate-700">Start with:</span>
        {starters.map((s) => (
          <button
            key={s.label}
            type="button"
            className="rounded-full border border-slate-300 px-3 py-1 text-slate-700 hover:border-blue-700 hover:text-blue-700"
            onClick={() => onDraft({ subject, message: `Hello ${lead.name.trim().split(/\s+/)[0]},\n\n${s.text}${signature}` })}
          >
            {s.label}
          </button>
        ))}
      </div>
      <label className="block">
        <span className="mb-1 block font-medium text-slate-700">Subject</span>
        <input className={inputClass} value={subject} maxLength={200} required onChange={(e) => onDraft({ subject: e.target.value, message })} />
      </label>
      <label className="block">
        <span className="mb-1 block font-medium text-slate-700">Your reply to {lead.email}</span>
        <textarea className={`${inputClass} min-h-[11rem]`} value={message} maxLength={10000} required onChange={(e) => onDraft({ subject, message: e.target.value })} />
      </label>
      <div aria-live="polite">
        {send.isError && <p className="rounded-lg bg-red-50 px-4 py-3 font-medium text-red-800">{failureMessage(send.error)}</p>}
        {sentTo && !send.isPending && !send.isError && <p className="rounded-lg bg-emerald-50 px-4 py-3 font-medium text-emerald-900">Reply sent to {sentTo}. A copy is on its way to your inbox.</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={!ready || send.isPending} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">
          <Send className="h-4 w-4" aria-hidden="true" />
          {send.isPending ? 'Sending…' : 'Send reply'}
        </button>
        {whatsapp && (
          <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-50">
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            WhatsApp
          </a>
        )}
        <a href={`mailto:${lead.email}?subject=${encodeURIComponent(subject)}`} className="font-medium text-blue-700 hover:underline">
          Use my email app
        </a>
      </div>
    </form>
  );
}
