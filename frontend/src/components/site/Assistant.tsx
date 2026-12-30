// The assistant on /services/ai-agents-chatbots: a chat to try, and a recorded test conversation.
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../../api/axios';
import type { ChatExample } from '../../data/assistantExample';
import { trackEvent } from '../../utils/analytics';
import { ArrowRight, Section, SectionHeading } from './ui';
import WhatsAppLink, { WhatsAppIcon } from './WhatsAppLink';

type Status = 'answered' | 'unknown' | 'handover' | 'off_topic';
interface Answer {
  reply: string;
  status: Status;
  page: { path: string; label: string } | null;
}
interface Line extends Partial<Answer> {
  from: 'visitor' | 'assistant';
  text: string;
}

const MAX = 400;
const suggestions = ['How much does a WhatsApp chatbot cost?', 'What if it gives a wrong answer?', 'هل يستطيع المساعد الرد على عملائي بالعربية؟'];
const stopped: Record<string, string> = {
  visitor_limit: 'You have reached the number of questions for today. Please ask Naqash directly.',
  chat_full: 'This test chat is full. Start a new one, or ask Naqash directly.',
  unavailable: 'The assistant can’t answer right now. Please ask Naqash directly.',
  too_fast: 'That was quick. Please wait a minute and ask again.',
};

const labels: Partial<Record<Status, string>> = { unknown: 'Says it does not know', handover: 'Passes to a person' };

function Bubble({ from, text, status, children }: { from: Line['from']; text: string; status?: Status; children?: ReactNode }) {
  const mine = from === 'visitor';
  return (
    <li className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
      <div className={`max-w-[88%] rounded-2xl px-4 py-2.5 leading-relaxed ${mine ? 'rounded-br-sm bg-[#1f7a5a] text-white' : 'rounded-bl-sm bg-white text-slate-900 ring-1 ring-slate-200'}`}>
        <span className="sr-only">{mine ? 'Visitor: ' : 'Assistant: '}</span>
        <p dir="auto" className="whitespace-pre-line [overflow-wrap:anywhere]">
          {text}
        </p>
      </div>
      {status && labels[status] && <p className="mt-1.5 rounded-full bg-amber-100 px-3 py-0.5 text-sm font-medium text-amber-900">{labels[status]}</p>}
      {children}
    </li>
  );
}

const Frame = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200">
    <p className="bg-slate-950 px-5 py-3 font-semibold text-white">{title}</p>
    {children}
  </div>
);

/** A recorded conversation, word for word as it was in the test run. */
export function RecordedChat({ example }: { example: ChatExample }) {
  return (
    <figure data-testid="recorded-chat">
      <Frame title={example.title}>
        <ol className="space-y-3 p-4 sm:p-5" lang={example.lang}>
          {example.lines.flatMap((line) => [<Bubble key={line.q} from="visitor" text={line.q} />, <Bubble key={`${line.q}-reply`} from="assistant" text={line.reply} status={line.status} />])}
        </ol>
      </Frame>
      <figcaption className="mt-3 text-sm text-slate-600">{example.caption}</figcaption>
    </figure>
  );
}

export function TryAssistant() {
  const [available, setAvailable] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [stop, setStop] = useState('');
  const state = useRef<string | null>(null);
  const log = useRef<HTMLOListElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let here = true;
    apiClient
      .get('/assistant')
      .then(({ data }) => here && setAvailable(data?.available === true))
      .catch(() => {});
    return () => {
      here = false;
    };
  }, []);

  // Keeps the newest line in view inside the chat, without moving the page
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [lines, busy, stop]);

  if (!available) return null;

  const ask = async (text: string) => {
    const asked = text.trim();
    if (asked.length < 2 || busy) return;
    setBusy(true);
    setStop('');
    setQuestion('');
    setLines((old) => [...old, { from: 'visitor', text: asked }]);
    // Counts that a question was asked, never what it says
    trackEvent('assistant_question', { number: lines.filter((l) => l.from === 'visitor').length + 1 });
    try {
      const { data } = await apiClient.post<Answer & { state: string }>('/assistant', { question: asked, state: state.current });
      state.current = data.state;
      setLines((old) => [...old, { from: 'assistant', text: data.reply, ...data }]);
    } catch (error) {
      const response = (error as { response?: { status: number; data?: { reason?: string } } }).response;
      const reason = response?.data?.reason ?? (response?.status === 429 ? 'too_fast' : 'unavailable');
      setLines((old) => old.slice(0, -1));
      setQuestion(asked);
      setStop(reason);
    } finally {
      setBusy(false);
      input.current?.focus({ preventScroll: true });
    }
  };

  const restart = () => {
    state.current = null;
    setLines([]);
    setStop('');
    input.current?.focus({ preventScroll: true });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void ask(question);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey) return;
    event.preventDefault();
    // Enter also confirms a word in Chinese, Japanese and Korean keyboards; Safari reports that as key 229
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.currentTarget.form?.requestSubmit();
  };

  return (
    <Section labelledBy="try-assistant-heading" id="try-assistant">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14" data-testid="try-assistant">
        <div>
          <SectionHeading id="try-assistant-heading" title="Try one: ask this website" intro="This assistant answers questions about my services, in the language you write in. It knows only the text of this website, so it says when it does not know." />
          <ul className="-mt-4 space-y-2 text-slate-600">
            <li>You are talking to an AI, and it can make mistakes.</li>
            <li>It cannot give a price, agree a date or book anything.</li>
            <li>
              Your questions are sent to Anthropic (Claude) to write the answer. This website does not store them. Please leave out private details.{' '}
              <Link to="/privacy-policy" className="text-blue-700 underline underline-offset-4">
                Privacy policy
              </Link>
            </li>
          </ul>
        </div>

        <Frame title="Website assistant (AI)">
          <ol ref={log} role="log" aria-label="Conversation" tabIndex={0} className="h-[22rem] space-y-3 overflow-y-auto overscroll-contain p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 sm:p-5">
            <Bubble from="assistant" text="Hello! Ask me about chatbots, websites, apps, SEO or how a project works." />
            {lines.map((line, i) => (
              <Bubble key={i} from={line.from} text={line.text} status={line.status}>
                {line.from === 'assistant' && (line.page || line.status === 'handover' || line.status === 'unknown') && (
                  <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 px-1 text-sm font-semibold">
                    {line.page && (
                      <Link to={line.page.path} className="inline-flex items-center gap-1.5 py-1 text-blue-700 underline underline-offset-4">
                        {line.page.label} <ArrowRight className="h-4 w-4" />
                      </Link>
                    )}
                    {line.status !== 'answered' && (
                      <WhatsAppLink place="assistant" topic="AI Agents & Chatbots" className="inline-flex items-center gap-1.5 py-1 text-blue-700 underline underline-offset-4">
                        <WhatsAppIcon className="h-4 w-4" /> Ask Naqash
                      </WhatsAppLink>
                    )}
                  </p>
                )}
              </Bubble>
            ))}
            {busy && (
              <li className="px-1 text-slate-500" data-testid="assistant-busy">
                Writing…
              </li>
            )}
          </ol>

          <div className="border-t border-slate-200 bg-white p-4 sm:p-5">
            {stop && (
              <p role="alert" className="mb-3 text-slate-800">
                {stopped[stop] ?? stopped.unavailable}{' '}
                <WhatsAppLink place="assistant" topic="AI Agents & Chatbots" className="font-semibold text-blue-700 underline underline-offset-4">
                  Open WhatsApp
                </WhatsAppLink>
              </p>
            )}
            {lines.length === 0 && (
              <ul className="mb-3 flex flex-wrap gap-2" aria-label="Example questions">
                {suggestions.map((text) => (
                  <li key={text}>
                    <button type="button" dir="auto" disabled={busy} onClick={() => void ask(text)} className="min-h-11 rounded-full border border-slate-300 px-4 py-2 text-start text-sm font-medium text-slate-700 hover:border-blue-600 hover:text-blue-700">
                      {text}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <form onSubmit={submit} className="flex items-end gap-2">
              <label htmlFor="assistant-question" className="sr-only">
                Your question
              </label>
              <textarea
                ref={input}
                id="assistant-question"
                dir="auto"
                rows={1}
                maxLength={MAX}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Type your question"
                className="max-h-32 min-h-12 w-full resize-none rounded-xl border border-slate-300 px-4 py-3 text-base [field-sizing:content] focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button type="submit" aria-disabled={busy || question.trim().length < 2} className="min-h-12 flex-none rounded-xl bg-blue-700 px-5 font-semibold text-white hover:bg-blue-800 aria-disabled:opacity-60">
                Ask
              </button>
            </form>
            {lines.length > 0 && (
              <button type="button" onClick={restart} disabled={busy} className="mt-3 py-1 text-sm font-semibold text-blue-700 underline underline-offset-4">
                Start a new chat
              </button>
            )}
          </div>
        </Frame>
      </div>
    </Section>
  );
}
