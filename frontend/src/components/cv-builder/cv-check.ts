// Checks a CV for mistakes that cost interviews before it is downloaded. Runs in the browser.
import type { CVData } from './cv-form';
import { cvPlainText } from './ats-match';
import { descriptionLines, monthNumber, sortNewestFirst } from './cv-sections';

export interface CvIssue {
  id: string;
  /** fix = missing or contradictory information; improve = advice. */
  level: 'fix' | 'improve';
  message: string;
  /** Builder step where it is edited. */
  step: number;
}

const text = (v: unknown) => String(v ?? '').trim();

export function checkCv(data: CVData, now = new Date()): CvIssue[] {
  const issues: CvIssue[] = [];
  const add = (id: string, level: CvIssue['level'], step: number, message: string) => issues.push({ id, level, step, message });

  if (!text(data.fullName)) add('name', 'fix', 1, 'Add your full name.');
  if (!text(data.email)) add('email', 'fix', 1, 'Add an email address so employers can reply.');
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text(data.email))) add('email-format', 'fix', 1, `"${text(data.email)}" does not look like a complete email address.`);
  if (!text(data.phoneNumber)) add('phone', 'fix', 1, 'Add a phone number with its country code, for example +971.');
  if (!text(data.jobTitle)) add('title', 'improve', 1, 'Add the job title you are applying for under your name.');

  if (!text(data.linkedin)) add('linkedin', 'improve', 1, 'Add your LinkedIn profile; recruiters often check it.');

  const summary = text(data.professionalSummary);
  if (!summary) add('summary', 'improve', 2, 'Add a two- or three-sentence summary; it is the first thing recruiters read.');
  else if (summary.length > 700) add('summary-long', 'improve', 2, `Your summary is ${summary.length} characters. Aim for 150 to 300.`);

  const jobs = (data.workExperience ?? []).filter((e) => text(e.jobTitle) || text(e.company) || text(e.description));
  if (!jobs.length) add('experience', 'improve', 3, 'Add your work experience, or internships and projects if you are starting out.');
  const thisMonth = now.getFullYear() * 12 + now.getMonth();
  jobs.forEach((job, i) => {
    const name = text(job.jobTitle) || text(job.company) || `experience ${i + 1}`;
    const start = monthNumber(job.startDate);
    const end = monthNumber(job.endDate);
    if (!text(job.jobTitle) || !text(job.company)) add(`job-name-${i}`, 'fix', 3, `Add the ${text(job.jobTitle) ? 'company' : 'job title'} for "${name}".`);
    if (!text(job.startDate)) add(`job-start-${i}`, 'fix', 3, `Add a start date for "${name}".`);
    if (start !== null && end !== null && end < start) add(`job-dates-${i}`, 'fix', 3, `"${name}" ends before it starts. Check the dates.`);
    if (start !== null && start > thisMonth) add(`job-future-${i}`, 'fix', 3, `"${name}" starts in the future. Check the date.`);
    const lines = descriptionLines(job.description);
    if (!lines.length) add(`job-text-${i}`, 'improve', 3, `Describe what you achieved as "${name}".`);
    else if (!lines.some((l) => /\d/.test(l.text))) add(`job-number-${i}`, 'improve', 3, `Add a number to "${name}", such as team size, budget, time saved or growth.`);
  });
  if (jobs.length > 1 && sortNewestFirst(jobs).some((job, i) => job !== jobs[i])) add('job-order', 'improve', 3, 'List your newest job first. Use "Sort newest first" in the experience step.');

  if (!(data.education ?? []).some((e) => text(e.degree) || text(e.institution))) add('education', 'improve', 4, 'Add your education.');
  const skills = text(data.skills)
    .split(',')
    .filter((s) => s.trim());
  if (skills.length < 5) add('skills', 'improve', 5, `You list ${skills.length} skill${skills.length === 1 ? '' : 's'}. Add at least 5 that match the job, separated by commas.`);
  const words = cvPlainText(data).split(/\s+/).filter(Boolean).length;
  if (words > 1100) add('length', 'improve', 3, `Your CV has about ${words} words. Keep it to two pages (roughly 1,000 words) by trimming older jobs.`);
  return issues.sort((a, b) => (a.level === b.level ? 0 : a.level === 'fix' ? -1 : 1));
}
