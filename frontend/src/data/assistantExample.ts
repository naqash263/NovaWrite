// Recorded test conversations with the website assistant, copied word for word from a run of
// "Assistant check (real answers)" on GitHub. Never write or correct a reply here by hand: run it again.
export interface ChatExample {
  title: string;
  caption: string;
  lang: 'en' | 'ar';
  lines: { q: string; reply: string; status: 'answered' | 'unknown' | 'handover' | 'off_topic' }[];
}

export const chatExamples: Partial<Record<'english' | 'arabic', ChatExample>> = {};
