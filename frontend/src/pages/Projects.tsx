import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../api/axios';
import AdPlacement from '../components/AdPlacement';
import { useSEO } from '../utils/seo';
import { pageHeroes, pageMeta } from '../data/pageMeta';
import { breadcrumbSchema } from '../utils/schema';
import LazyImage from '../components/LazyImage';
import { CaseStudyCard, CtaBand, PageHero } from '../components/site/ui';
import { caseStudies, type CaseStudy } from '../data/caseStudies';

interface Project {
  id: number;
  title: string;
  slug: string;
  summary?: string;
  description: string;
  product_description?: string;
  image_url?: string;
  project_url?: string;
  github_url?: string;
  technologies?: string[];
  features?: string[];
  status: string;
  is_featured: boolean;
  start_date?: string;
  end_date?: string;
}

const kinds: { label: string; match: (study: CaseStudy) => boolean }[] = [
  { label: 'All', match: () => true },
  { label: 'Apps', match: (c) => c.services.includes('app-development') },
  { label: 'Websites and tools', match: (c) => c.services.includes('web-development') },
  { label: 'AI and automation', match: (c) => c.services.some((s) => s === 'ai-automation' || s === 'ai-agents-chatbots') },
  { label: 'Business systems', match: (c) => c.services.includes('crm-business-systems') },
];

export default function Projects() {
  const [kind, setKind] = useState(0);
  useSEO({
    title: pageMeta.projects.title,
    description: pageMeta.projects.description,
    keywords: pageMeta.projects.keywords,
    url: pageMeta.projects.path,
    jsonLd: [breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Projects', path: pageMeta.projects.path }])],
  });

  const { data: projects = [], isLoading } = useQuery<Project[]>({
    queryKey: ['projects'],
    queryFn: async () => {
      const response = await apiClient.get('/projects');
      if (response.data.data) {
        return response.data.data;
      }
      if (Array.isArray(response.data)) {
        return response.data;
      }
      return [];
    },
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  const featuredProjects = projects.filter(p => p.is_featured);
  const regularProjects = projects.filter(p => !p.is_featured);

  return (
    <div className="bg-gray-50">
      <div className="mb-16">
        <PageHero title={pageHeroes.projects.title} lead={pageHeroes.projects.lead} picture="/images/case-studies/cloudpos4u-pos.webp" pictureOnPhone breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Projects' }]} />
      </div>
      
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-6 lg:px-8 pb-16">
        <div role="group" aria-label="Show" className="mb-8 flex flex-wrap gap-2">
          {kinds.map((k, i) => (
            <button
              key={k.label}
              type="button"
              aria-pressed={kind === i}
              onClick={() => setKind(i)}
              className="rounded-full bg-white px-5 py-2.5 font-medium text-slate-700 ring-1 ring-slate-300 hover:ring-blue-700 aria-pressed:bg-blue-700 aria-pressed:text-white aria-pressed:ring-blue-700"
            >
              {k.label}
            </button>
          ))}
        </div>
        <div className="mb-16 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {caseStudies.filter(kinds[kind].match).map((study) => (
            <CaseStudyCard key={study.slug} study={study} />
          ))}
        </div>

        <AdPlacement position="content-top" className="mb-8" />

        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="bg-white rounded-lg shadow-md p-6 animate-pulse">
                <div className="h-48 bg-gray-200 rounded mb-4"></div>
                <div className="h-6 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </div>
            ))}
          </div>
        ) : projects.length === 0 ? null : (
          <>
            {featuredProjects.length > 0 && (
              <div className="mb-12">
                <h2 className="title-lg mb-6 text-slate-900">Featured builds</h2>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {featuredProjects.map((project) => (
                    <ProjectCard key={project.id} project={project} />
                  ))}
                </div>
              </div>
            )}

            {regularProjects.length > 0 && (
              <div>
                <h2 className="title-lg mb-6 text-slate-900">More builds</h2>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {regularProjects.map((project) => (
                    <ProjectCard key={project.id} project={project} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <AdPlacement position="content-bottom" className="mt-8" />
      </div>
      <CtaBand />
    </div>
  );
}

function ProjectCard({ project }: { project: Project }) {
  return (
    <Link
      to={`/projects/${project.slug}`}
      className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition-shadow group"
    >
      {project.image_url && (
        <div className="relative h-48 overflow-hidden">
          <LazyImage
            src={project.image_url}
            alt={project.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          {project.is_featured && (
            <div className="absolute top-2 right-2 bg-yellow-400 text-yellow-900 px-3 py-1 rounded-full text-xs font-bold">
              ⭐ Featured
            </div>
          )}
        </div>
      )}
      
      <div className="p-6">
        <div className="flex items-center justify-between mb-2">
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
            project.status === 'completed' ? 'bg-green-100 text-green-800' :
            project.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
            'bg-blue-100 text-blue-800'
          }`}>
            {project.status.replace('_', ' ')}
          </span>
        </div>

        <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
          {project.title}
        </h3>
        
        {project.summary && (
          <p className="text-gray-600 mb-4 line-clamp-2">{project.summary}</p>
        )}

        {project.technologies && project.technologies.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {project.technologies.slice(0, 3).map((tech, idx) => (
              <span key={idx} className="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded">
                {tech}
              </span>
            ))}
            {project.technologies.length > 3 && (
              <span className="text-gray-500 text-xs">+{project.technologies.length - 3} more</span>
            )}
          </div>
        )}

        <div className="flex items-center justify-between text-sm text-gray-500">
          <span className="text-blue-600 font-medium group-hover:text-blue-700">
            View Details →
          </span>
          {project.start_date && (
            <span>{new Date(project.start_date).getFullYear()}</span>
          )}
        </div>
      </div>
    </Link>
  );
}

