import apiClient from '../api/axios';
import type { SearchItem, SearchType } from '../data/searchIndex';

export type { SearchItem, SearchType } from '../data/searchIndex';

export const searchLabels: Record<SearchType, string> = {
  service: 'Service',
  tool: 'Free tool',
  'case-study': 'Case study',
  page: 'Page',
  blog: 'Article',
  workflows: 'Workflow template',
  projects: 'Project',
  community: 'Community',
};

export const searchPages = async (query: string, limit?: number): Promise<SearchItem[]> => (await import('../data/searchIndex')).searchPages(query, limit);

/** Articles, templates, projects and community cases. `suggest` is the quick version for the menu. */
export async function searchContent(query: string, options: { suggest?: boolean; signal?: AbortSignal } = {}): Promise<SearchItem[]> {
  const { data } = await apiClient.get('/search', { params: { q: query.slice(0, 100), ...(options.suggest ? { suggest: 1 } : {}) }, signal: options.signal, timeout: 15_000 });
  return Array.isArray(data?.data) ? data.data : [];
}
