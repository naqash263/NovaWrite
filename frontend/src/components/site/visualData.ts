import { Bot, Cloud, Code2, Database, Lock, Network, Send, Server, Workflow, Wrench, type LucideIcon } from 'lucide-react';
import { API_CONFIG } from '../../config/api';

/** Desk pictures, rendered by scripts/site-art. */
export const art = (name: string) => `/images/art/${name}.webp`;

/** For articles without a picture of their own: a desk picture that fits the topic. */
const topicArt: [RegExp, string][] = [
  [/seo/i, 'service-seo-organic-growth'],
  [/power bi|dashboard/i, 'tools-conversion'],
  [/chatbot|customer (service|support)|openai|sora/i, 'service-ai-agents-chatbots'],
  [/testing|security|compliance/i, 'service-qa-test-automation'],
  [/lead|crm|sales team/i, 'service-crm-business-systems'],
  [/marketing|personali[sz]ation|payment/i, 'service-digital-marketing'],
  [/commerce|shopping|selling/i, 'service-web-development'],
  [/inventory|manufacturer|healthcare|real estate|orchestration|beginner/i, 'service-technical-project-management'],
  [/webhook|api|event-driven|cloud|database/i, 'service-saas-product-development'],
  [/no-code|n8n|make\.com|zapier/i, 'workflows'],
  [/tools/i, 'tools-ai'],
  [/analytics|intelligence|data|finance/i, 'tools-conversion'],
  [/\bai\b|automation|workflow/i, 'service-ai-automation'],
];
type PicturedPost = { title: string; featured_image?: string | null; thumbnail?: string | null; category?: { name: string } };
export const topicPicture = (post: PicturedPost) => art(topicArt.find(([pattern]) => pattern.test(`${post.title} ${post.category?.name}`))?.[1] ?? 'method');
/** The picture the server draws from the content (backend Thumbnail.php): whole, small for lists, or the drawing without the title. */
export const drawnPicture = (thumbnail: string, variant: '' | '-s' | '-art' = '') => `${API_CONFIG.STORAGE_URL}${thumbnail.replace(/\.webp$/, `${variant}.webp`)}`;
export const drawnSet = (thumbnail: string) => `${drawnPicture(thumbnail, '-s')} 640w, ${drawnPicture(thumbnail)} 1200w`;
export const postPicture = (post: PicturedPost) =>
  !post.featured_image ? (post.thumbnail ? drawnPicture(post.thumbnail) : topicPicture(post)) : /^(https?:|\/)/.test(post.featured_image) ? post.featured_image : API_CONFIG.getStorageUrl(post.featured_image);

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
