import { Bot, Cloud, Code2, Database, Lock, Network, Send, Server, Workflow, Wrench, type LucideIcon } from 'lucide-react';

/** Desk pictures, rendered by scripts/site-art. */
export const art = (name: string) => `/images/art/${name}.webp`;

const topicIcons: [RegExp, LucideIcon][] = [
  [/automation/i, Workflow],
  [/\bai\b/i, Bot],
  [/database/i, Database],
  [/cloud/i, Cloud],
  [/network|security/i, Lock],
  [/devops|ci\/cd/i, Network],
  [/program/i, Code2],
  [/system/i, Server],
  [/support/i, Wrench],
];
export const topicIcon = (name = ''): LucideIcon => topicIcons.find(([pattern]) => pattern.test(name))?.[1] ?? Send;
