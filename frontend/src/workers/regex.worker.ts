// Runs the regex tester's pattern away from the page, so a slow pattern can be stopped.
import { runRegex, type RegexJob } from '../utils/regexRun';

self.onmessage = (e: MessageEvent<RegexJob>) => {
  self.postMessage({ id: e.data.id, result: runRegex(e.data) });
};
self.postMessage('ready');
