export const MAX_MATCHES = 2_000;
/** A match that takes longer than this is stopped. */
export const TIME_LIMIT_MS = 1_000;

export interface Match {
  text: string;
  index: number;
  groups: (string | undefined)[];
}

export type RegexResult =
  | { kind: 'error'; message: string }
  | { kind: 'ok'; matches: Match[]; truncated: boolean; ms: number; replaced?: string };

export interface RegexJob {
  id: number;
  pattern: string;
  flags: string;
  text: string;
  replacement: string | null;
}

export function runRegex({ pattern, flags, text, replacement }: RegexJob): RegexResult {
  let re: RegExp;
  try {
    re = new RegExp(pattern, flags);
  } catch (e) {
    return { kind: 'error', message: e instanceof Error ? e.message : 'Invalid regular expression' };
  }
  const start = performance.now();
  const matches: Match[] = [];
  const repeat = flags.includes('g');
  let truncated = false;
  re.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    matches.push({ text: m[0], index: m.index, groups: m.slice(1) });
    if (!repeat) break;
    if (matches.length >= MAX_MATCHES) {
      truncated = true;
      break;
    }
    if (m[0] === '') {
      const code = text.codePointAt(re.lastIndex) ?? 0;
      re.lastIndex += flags.includes('u') && code > 0xffff ? 2 : 1;
    }
  }
  let replaced: string | undefined;
  if (replacement !== null) {
    re.lastIndex = 0;
    replaced = text.replace(re, replacement);
  }
  return { kind: 'ok', matches, truncated, ms: performance.now() - start, replaced };
}
