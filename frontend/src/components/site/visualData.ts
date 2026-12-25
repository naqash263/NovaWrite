import { Bot, Cloud, Code2, Database, Lock, Network, Send, Server, Workflow, Wrench, type LucideIcon } from 'lucide-react';
import { API_CONFIG } from '../../config/api';

/** Desk pictures, rendered by scripts/site-art. */
export const art = (name: string) => `/images/art/${name}.webp`;

/** For articles without a picture of their own: a desk picture that fits the topic. */
const topicArt: [RegExp, string][] = [
  [/seo/i, 'service-seo-organic-growth'],
  [/market|commerce|sales/i, 'service-digital-marketing'],
  [/analytics|intelligence|dashboard|finance/i, 'service-crm-business-systems'],
  [/\bai\b|automation|n8n|workflow/i, 'service-ai-automation'],
];
type PicturedPost = { title: string; featured_image?: string; category?: { name: string } };
export const topicPicture = (post: PicturedPost) => art(topicArt.find(([pattern]) => pattern.test(`${post.category?.name} ${post.title}`))?.[1] ?? 'method');
export const postPicture = (post: PicturedPost) =>
  !post.featured_image ? topicPicture(post) : /^(https?:|\/)/.test(post.featured_image) ? post.featured_image : API_CONFIG.getStorageUrl(post.featured_image);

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
