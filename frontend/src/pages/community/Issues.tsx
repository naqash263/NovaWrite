import React, { useState, useEffect } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, ThumbsUp } from 'lucide-react';
import { CommunityHero } from '../../components/site/ListHero';
import { IconTile } from '../../components/site/visual';
import Pagination from '../../components/Pagination';
import { drawnPicture, topicIcon } from '../../components/site/visualData';
import apiClient from '../../api/axios';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useSEO } from '../../utils/seo';
import { breadcrumbSchema } from '../../utils/schema';
import { pageMeta } from '../../data/pageMeta';
import AdPlacement from '../../components/AdPlacement';

interface Issue {
  id: number;
  title: string;
  slug: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed' | 'duplicate';
  priority: 'low' | 'medium' | 'high' | 'critical';
  upvotes_count: number;
  comments_count: number;
  views_count: number;
  is_upvoted?: boolean;
  is_pinned: boolean;
  created_at: string;
  user?: {
    id: number;
    name: string;
  };
  guest_name?: string;
  category?: {
    id: number;
    name: string;
    color: string;
  };
  assignee?: {
    id: number;
    name: string;
  };
  labels?: string[];
  thumbnail?: string | null;
}

interface IssueCategory {
  id: number;
  name: string;
  slug: string;
  color: string;
  issues_count?: number;
}

interface IssueList {
  issues: Issue[];
  pagination: { current_page: number; last_page: number; per_page: number; total: number };
}

const noPages: IssueList['pagination'] = { current_page: 1, last_page: 1, per_page: 15, total: 0 };

export default function Issues() {
  const [searchParams, setSearchParams] = useSearchParams();
  // The address holds the filters, so links, reloads and the back button all work
  const urlSearch = searchParams.get('search') ?? '';
  const statusFilter = searchParams.get('status') ?? '';
  const priorityFilter = searchParams.get('priority') ?? '';
  const categoryFilter = searchParams.get('category_id') ?? '';
  const sortBy = searchParams.get('sort_by') ?? 'created_at';
  const currentPage = Math.max(1, Number(searchParams.get('page')) || 1);
  const queryClient = useQueryClient();

  const change = (values: Record<string, string>, replace = false) =>
    setSearchParams(
      (prev) => {
        for (const [key, value] of Object.entries(values)) {
          if (value) prev.set(key, value);
          else prev.delete(key);
        }
        // Another filter starts at its first page
        if (!('page' in values)) prev.delete('page');
        return prev;
      },
      { replace },
    );

  // What is typed goes into the address after a short pause
  const [search, setSearch] = useState(urlSearch);
  const [knownSearch, setKnownSearch] = useState(urlSearch);
  if (knownSearch !== urlSearch) {
    setKnownSearch(urlSearch);
    if (search.trim() !== urlSearch) setSearch(urlSearch);
  }
  useEffect(() => {
    if (search.trim() === urlSearch) return;
    const timer = setTimeout(() => change({ search: search.trim() }, true), 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const listKey = ['community-issues', urlSearch, statusFilter, priorityFilter, categoryFilter, sortBy, currentPage];
  const { data: list, isLoading: loading } = useQuery({
    queryKey: listKey,
    queryFn: async (): Promise<IssueList> => {
      const params = Object.fromEntries(
        Object.entries({ view: 'cards', per_page: 15, page: currentPage, search: urlSearch, status: statusFilter, priority: priorityFilter, category_id: categoryFilter, sort_by: sortBy, sort_order: 'desc' }).filter(([, value]) => value !== ''),
      );
      const { data } = await apiClient.get('/issues', { params });
      return { issues: data.data ?? [], pagination: data.pagination ?? noPages };
    },
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
  const issues = list?.issues ?? [];
  const pagination = list?.pagination ?? noPages;

  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['community-categories'],
    queryFn: async () => ((await apiClient.get('/issue-categories')).data.data ?? []) as IssueCategory[],
    staleTime: 5 * 60 * 1000,
  });
  const { data: stats } = useQuery({
    queryKey: ['community-stats'],
    queryFn: async () => {
      const { data } = (await apiClient.get('/issues/stats')).data as { data: { total?: number; closed?: number; resolved?: number } };
      return { total: data.total ?? 0, solved: (data.closed ?? 0) + (data.resolved ?? 0) };
    },
    staleTime: 5 * 60 * 1000,
  });

  const [showFilters, setShowFilters] = useState(false);

  useSEO({
    title: pageMeta.community.title + (currentPage > 1 ? ` - Page ${currentPage}` : ''),
    description: pageMeta.community.description,
    keywords: pageMeta.community.keywords,
    url: pageMeta.community.path + (currentPage > 1 ? `?page=${currentPage}` : ''),
    jsonLd: [breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Community', path: pageMeta.community.path }])],
  });

  const handleUpvote = async (issueId: number) => {
    try {
      const response = await apiClient.post(`/issues/${issueId}/upvote`);
      if (response.data.success) {
        // Update local state
        queryClient.setQueryData<IssueList>(listKey, (old) => old && {
          ...old,
          issues: old.issues.map((issue) => (issue.id === issueId ? { ...issue, is_upvoted: response.data.upvoted, upvotes_count: response.data.upvotes_count } : issue)),
        });
      }
    } catch (error) {
      console.error('Error toggling upvote:', error);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      open: 'bg-green-100 text-green-800',
      in_progress: 'bg-blue-100 text-blue-800',
      resolved: 'bg-emerald-100 text-emerald-900',
      closed: 'bg-gray-200 text-gray-700',
      duplicate: 'bg-yellow-100 text-yellow-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <CommunityHero stats={stats} />
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <aside className="lg:col-span-1">
            <button
              type="button"
              aria-expanded={showFilters}
              aria-controls="issue-filters"
              onClick={() => setShowFilters((open) => !open)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 font-semibold text-blue-700 ring-1 ring-slate-200 lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> Filter and sort
            </button>
            <div id="issue-filters" className={`sticky top-4 mt-4 space-y-6 lg:mt-0 lg:block ${showFilters ? '' : 'hidden'}`}>
              {/* Filters */}
              <div className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
                <h2 className="text-lg font-bold text-gray-900 mb-4">Filters</h2>
                
                {/* Status Filter */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <select
                    aria-label="Status"
                    value={statusFilter}
                    onChange={(e) => change({ status: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                  >
                    <option value="">All Status</option>
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                {/* Priority Filter */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
                  <select
                    aria-label="Priority"
                    value={priorityFilter}
                    onChange={(e) => change({ priority: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                  >
                    <option value="">All Priorities</option>
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                {/* Category Filter */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category
                    {categoriesLoading && (
                      <span className="text-xs text-gray-500 ml-2">(Loading...)</span>
                    )}
                  </label>
                  <select
                    aria-label="Category"
                    value={categoryFilter}
                    onChange={(e) => change({ category_id: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                    disabled={categoriesLoading}
                  >
                    <option value="">All Categories</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name} {cat.issues_count !== undefined && `(${cat.issues_count})`}
                      </option>
                    ))}
                  </select>
                  
                </div>

                {/* Sort By */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Sort By</label>
                  <select
                    aria-label="Sort by"
                    value={sortBy}
                    onChange={(e) => change({ sort_by: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                  >
                    <option value="created_at">Newest</option>
                    <option value="upvotes_count">Most Upvoted</option>
                    <option value="comments_count">Most Comments</option>
                    <option value="priority">Priority</option>
                    <option value="updated_at">Recently Updated</option>
                  </select>
                </div>

                {/* Clear Filters Button */}
                {(statusFilter || priorityFilter || categoryFilter || search) && (
                  <Button
                    variant="outline"
                    onClick={() => setSearchParams({})}
                    className="w-full"
                  >
                    Clear All Filters
                  </Button>
                )}
              </div>

              <AdPlacement position="sidebar" />
            </div>
          </aside>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <div className="mb-6">
              {/* Search */}
              <Input
                placeholder="Search issues..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                leftIcon={
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                }
              />
            </div>

            {categoriesLoading && (
              <div className="mb-6" aria-hidden="true">
                <div className="mb-3 h-7 w-40 rounded bg-slate-200" />
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                  {Array.from({ length: 10 }, (_, i) => (
                    <div key={i} className="h-[9.25rem] rounded-2xl bg-white ring-1 ring-slate-200" />
                  ))}
                </div>
              </div>
            )}
            {!categoriesLoading && categories.length > 0 && (
              <nav aria-labelledby="topics-heading" className="mb-6">
                <h2 id="topics-heading" className="mb-3 font-display text-xl font-semibold text-slate-900">Browse by topic</h2>
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                  {categories.filter((cat) => cat.issues_count !== 0).slice(0, 10).map((cat, i) => (
                    <li key={cat.id}>
                      <Link
                        to={`/community/issues?category_id=${cat.id}`}
                        aria-current={categoryFilter === String(cat.id) ? 'true' : undefined}
                        className="flex h-full flex-col items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 transition-shadow hover:shadow-md aria-[current]:ring-2 aria-[current]:ring-blue-700"
                      >
                        <IconTile icon={topicIcon(cat.name)} tone={i} />
                        <span className="font-semibold leading-snug text-slate-900">
                          {cat.name}
                          {cat.issues_count !== undefined && <span className="block text-sm font-normal text-slate-500">{cat.issues_count} cases</span>}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            {/* Ad: Content Top */}
            <AdPlacement position="content-top" className="mb-6" />

            {/* Issues List */}
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="bg-white rounded-lg shadow-md p-6 animate-pulse">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  </div>
                ))}
              </div>
            ) : issues.length === 0 ? (
              <div className="bg-white rounded-lg shadow-md p-12 text-center">
                <p className="text-gray-600 mb-4">No questions found. Be the first to ask a question!</p>
                <Link to="/community/issues/create">
                  <Button>Ask a Question</Button>
                </Link>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  {issues.map((issue, index) => (
                    <React.Fragment key={issue.id}>
                      <article className="flex flex-wrap items-start gap-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200 transition-shadow hover:shadow-md sm:flex-nowrap sm:p-5">
                        {issue.thumbnail ? (
                          <img src={drawnPicture(issue.thumbnail, '-s')} alt="" width={640} height={360} loading="lazy" decoding="async" className="aspect-video w-full flex-none rounded-lg bg-blue-50 object-cover sm:w-44" />
                        ) : (
                          <IconTile icon={topicIcon(issue.category?.name)} tone={issue.category?.id ?? 0} className="hidden h-14 w-14 sm:flex" />
                        )}
                        <div className="min-w-0 flex-1">
                          <h3 className="text-lg font-semibold leading-snug text-slate-900">
                            {issue.is_pinned && <span aria-label="Pinned">📌 </span>}
                            <Link to={`/community/issues/${issue.slug || issue.id}`} className="hover:text-blue-700">
                              {issue.title}
                            </Link>
                          </h3>
                          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${getStatusColor(issue.status)}`}>{issue.status === 'resolved' ? '✓ Solved' : issue.status.replace('_', ' ')}</span>
                            {issue.category && (
                              <Link to={`/community/issues?category_id=${issue.category.id}`} className="font-medium text-blue-700 hover:underline">
                                {issue.category.name}
                              </Link>
                            )}
                            <span>{formatDate(issue.created_at)}</span>
                            {issue.comments_count > 0 && <span>{issue.comments_count} comments</span>}
                          </p>
                        </div>
                        <button
                          onClick={() => handleUpvote(issue.id)}
                          aria-label={`Upvote ${issue.title}`}
                          aria-pressed={!!issue.is_upvoted}
                          className={`flex flex-none items-center gap-1.5 rounded-lg px-3 py-2 transition-colors ${issue.is_upvoted ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                        >
                          <ThumbsUp className="h-4 w-4" aria-hidden="true" />
                          {issue.upvotes_count}
                        </button>
                      </article>

                    {/* Ad: Between Issues - Show after every 5 issues */}
                    {(index + 1) % 5 === 0 && (index + 1) < issues.length && (
                      <div className="my-6">
                        <AdPlacement position="between-posts" />
                      </div>
                    )}
                  </React.Fragment>
                ))}
                </div>
              </>
            )}

            {/* Ad: Content Bottom */}
            <AdPlacement position="content-bottom" className="mt-6" />

            {/* Pagination */}
            {pagination.last_page > 1 && (
              <Pagination
                currentPage={pagination.current_page}
                lastPage={pagination.last_page}
                total={pagination.total}
                perPage={pagination.per_page}
                hrefFor={(page) => {
                  const params = new URLSearchParams(searchParams);
                  if (page > 1) params.set('page', String(page));
                  else params.delete('page');
                  return `/community/issues${params.size ? `?${params}` : ''}`;
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

