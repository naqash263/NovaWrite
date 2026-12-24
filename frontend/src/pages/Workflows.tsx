import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clock, Download, Gauge } from 'lucide-react';
import { Link } from 'react-router-dom';
import apiClient from '../api/axios';
import { WorkflowPicture } from '../components/site/visual';
import { art } from '../components/site/visualData';
import AdPlacement from '../components/AdPlacement';
import { useSEO } from '../utils/seo';
import { pageHeroes, pageMeta } from '../data/pageMeta';
import { breadcrumbSchema } from '../utils/schema';
import { WorkflowCardSkeleton } from '../components/Skeleton';
import WorkflowDownloadModal from '../components/WorkflowDownloadModal';
import { PageHero } from '../components/site/ui';
import { generateDateBasedUrl } from '../utils/urlHelpers';

interface WorkflowCategory {
  id: number;
  name: string;
  slug: string;
  workflows_count?: number;
}

interface WorkflowFile {
  id: number;
  display_name?: string;
  description?: string;
  file?: {
    name: string;
    size: number;
  };
}

interface Workflow {
  id: number;
  title: string;
  slug: string;
  summary: string;
  description: string;
  instructions?: string;
  tools: string[];
  benefits: string[];
  estimated_time?: string;
  difficulty?: string;
  tags?: string[];
  is_premium: boolean;
  category?: WorkflowCategory;
  files: WorkflowFile[];
  created_at?: string;
  published_at?: string;
}

export default function Workflows() {
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [downloadModal, setDownloadModal] = useState<{
    isOpen: boolean;
    workflowFile: { id: number; name: string } | null;
    workflowName: string;
    isPremium?: boolean;
  }>({
    isOpen: false,
    workflowFile: null,
    workflowName: '',
    isPremium: false,
  });

  // Debounce search input
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setSearchQuery(searchInput);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchInput]);

  useSEO({
    title: pageMeta.workflows.title,
    description: pageMeta.workflows.description,
    keywords: pageMeta.workflows.keywords,
    url: pageMeta.workflows.path,
    image: '/images/AI Automation.png',
    jsonLd: [breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Workflow Templates', path: pageMeta.workflows.path }])],
  });

  const { data: categories = [], isLoading: categoriesLoading } = useQuery<WorkflowCategory[]>({
    queryKey: ['workflow-categories'],
    queryFn: async () => {
      const response = await apiClient.get('/workflow-categories');
      // Handle both response structures
      if (response.data.data) {
        return response.data.data;
      }
      if (Array.isArray(response.data)) {
        return response.data;
      }
      return [];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  const { data: workflows = [], isLoading: workflowsLoading } = useQuery<Workflow[]>({
    queryKey: ['workflows', selectedCategory, searchQuery],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedCategory) params.append('category_id', selectedCategory.toString());
      if (searchQuery) params.append('search', searchQuery);
      
      const response = await apiClient.get(`/workflows?${params.toString()}`);
      // Handle both response structures
      if (response.data.data) {
        return response.data.data;
      }
      if (Array.isArray(response.data)) {
        return response.data;
      }
      return [];
    },
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
    enabled: !searchQuery || searchQuery.length >= 3, // Only search when query is at least 3 characters
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  const handleDownload = (workflowFile: any, workflowName: string, isPremium?: boolean) => {
    setDownloadModal({
      isOpen: true,
      workflowFile: { id: workflowFile.id, name: workflowFile.name },
      workflowName,
      isPremium: isPremium || false,
    });
  };

  const closeModal = () => {
    setDownloadModal({
      isOpen: false,
      workflowFile: null,
      workflowName: '',
      isPremium: false,
    });
  };

  const isLoading = categoriesLoading || workflowsLoading;

  return (
    <div className="bg-gray-50">
      <div className="mb-16">
        <PageHero title={pageHeroes.workflows.title} lead={pageHeroes.workflows.lead} picture={art('workflows')} pictureOnPhone breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Workflow Templates' }]} />
      </div>
      
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-6 lg:px-8 pb-16">
        {/* Ad: Content Top */}
        <AdPlacement position="content-top" className="mb-8" />
        
        <div className="mb-8 flex flex-col gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search workflows..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0 md:pb-0">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`flex-none whitespace-nowrap px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedCategory === null
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              All
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`flex-none whitespace-nowrap px-4 py-2 rounded-lg font-medium transition-colors ${
                  selectedCategory === category.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-100'
                }`}
              >
                {category.name}
                {category.workflows_count !== undefined && category.workflows_count > 0 && (
                  <span className="ml-2 text-sm opacity-75">({category.workflows_count})</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid md:grid-cols-2 gap-8">
            {Array.from({ length: 4 }).map((_, index) => (
              <WorkflowCardSkeleton key={index} />
            ))}
          </div>
        ) : workflows.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow-md">
            <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-gray-600 text-lg">No workflows found</p>
            <p className="text-gray-500 mt-2">
              {searchInput || selectedCategory
                ? 'Try adjusting your filters or search query'
                : 'Check back soon for new automation workflows!'}
            </p>
          </div>
        ) : (
          <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {workflows.map((workflow) => {
              const href = generateDateBasedUrl('workflows', workflow.slug, workflow.published_at || workflow.created_at || new Date().toISOString());
              const file = workflow.files?.[0];
              return (
                <article key={workflow.id} className="rise flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 transition-shadow hover:shadow-lg">
                  <WorkflowPicture tools={workflow.tools} />
                  <div className="flex flex-1 flex-col p-5">
                    <p className="flex flex-wrap items-center gap-x-3 text-sm font-medium text-blue-700">
                      {workflow.category?.name}
                      {workflow.is_premium && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">Premium</span>}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold leading-snug text-slate-900">
                      <Link to={href} className="hover:text-blue-700">
                        {workflow.title}
                      </Link>
                    </h3>
                    <p className="mt-2 line-clamp-2 text-slate-600">{workflow.summary || workflow.description}</p>
                    <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
                      {workflow.estimated_time && (
                        <li className="flex items-center gap-1.5">
                          <Clock className="h-4 w-4 flex-none" aria-hidden="true" />
                          <span className="sr-only">Time: </span>
                          {workflow.estimated_time.split(/[;,]/)[0]}
                        </li>
                      )}
                      {workflow.difficulty && (
                        <li className="flex items-center gap-1.5 capitalize">
                          <Gauge className="h-4 w-4 flex-none" aria-hidden="true" />
                          {workflow.difficulty}
                        </li>
                      )}
                    </ul>
                    <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
                      <Link to={href} className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
                        See how it works<span className="sr-only">: {workflow.title}</span>
                      </Link>
                      {file && (
                        <button
                          type="button"
                          onClick={() => handleDownload(file, workflow.title, workflow.is_premium)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-blue-700 ring-1 ring-slate-300 hover:bg-blue-50"
                        >
                          <Download className="h-4 w-4" aria-hidden="true" /> Download<span className="sr-only"> {workflow.title}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

            {/* Ad: Content Middle - After every 4 workflows */}
            {workflows.length > 4 && (
              <AdPlacement position="content-middle" className="my-8" />
            )}
            
            {/* Ad: Content Bottom */}
            <AdPlacement position="content-bottom" className="mt-8 mb-8" />
          </>
        )}

        <div className="mt-16 bg-blue-600 rounded-lg p-8 text-center text-white">
          <h2 className="text-3xl font-bold mb-4">Ready to Automate Your Business?</h2>
          <p className="text-xl mb-6 text-blue-100">
            Let's discuss how custom automation workflows can transform your operations
          </p>
          <a
            href="/contact"
            className="inline-block bg-white text-blue-600 px-8 py-3 rounded-lg hover:bg-blue-50 transition-colors font-semibold"
          >
            Get Started
          </a>
        </div>
      </div>

      {downloadModal.workflowFile && (
        <WorkflowDownloadModal
          workflowFile={downloadModal.workflowFile}
          workflowName={downloadModal.workflowName}
          isOpen={downloadModal.isOpen}
          onClose={closeModal}
          isPremium={downloadModal.isPremium}
        />
      )}
    </div>
  );
}