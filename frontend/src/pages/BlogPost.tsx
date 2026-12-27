import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import apiClient from '../api/axios';
import RelatedLinks from '../components/site/RelatedLinks';
import { FileList } from '../components/FileList';
import AdPlacement from '../components/AdPlacement';
import CommentSection from '../components/comments/CommentSection';
import TableOfContents from '../components/TableOfContents';
import { PostCard } from '../components/PostCard';
import NotFound from './NotFound';
import { Breadcrumbs, Container, CtaBand, LinkCards, Section, SectionHeading, Tags } from '../components/site/ui';
import { drawnPicture, postPicture, topicPicture } from '../components/site/visualData';
import { articleHeadings, readingMinutes } from '../utils/articleHeadings';
import { addClips } from '../components/site/stage/clip';
import { addGuideScenes } from '../components/site/stage/guide3d';
import { useSEO } from '../utils/seo';
import { services } from '../data/services';
import { popularTools } from '../data/siteLinks';
import { breadcrumbSchema, contentSchema, metaDescription } from '../utils/schema';
import { extractSlugFromUrl, generateDateBasedUrl } from '../utils/urlHelpers';
import { API_CONFIG } from '../config/api';

interface Post {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  featured_image?: string;
  thumbnail?: string | null;
  published_at: string;
  updated_at: string;
  meta_description?: string;
  meta_keywords?: string;
  category: {
    id: number;
    name: string;
  };
  user: {
    name: string;
  };
  tags?: {
    id: number;
    name: string;
    color: string;
  }[];
  files?: { id: number; name: string; original_name: string; mime_type: string; size: number }[];
}

const longDate = (value: string) => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export default function BlogPost() {
  const { slug, year, month, day } = useParams<{ slug?: string; year?: string; month?: string; day?: string }>();
  // Extract slug from URL (handles both date-based and old format)
  const actualSlug = slug || (year && month && day ? extractSlugFromUrl(window.location.pathname) : '');
  const navigate = useNavigate();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<'' | 'missing' | 'failed'>('');
  const [related, setRelated] = useState<Post[]>([]);
  const pictureDialog = useRef<HTMLDialogElement>(null);
  const article = useRef<HTMLDivElement>(null);
  const { headings, body } = useMemo(() => {
    const { html, headings } = articleHeadings(post?.content ?? '');
    // One object for the life of the article: React writes the text again whenever this object is a new one
    return { headings, body: { __html: html } };
  }, [post]);

  // Calculate SEO values safely
  const description = post ? metaDescription(post.meta_description, post.excerpt, post.content) : '';
  const canonicalPath = post ? generateDateBasedUrl('blog', post.slug, post.published_at, post.updated_at) : undefined;

  const getKeywords = () => {
    if (!post) return [];
    if (post.meta_keywords) {
      return post.meta_keywords.split(',').map(k => k.trim());
    }
    return post.category?.name ? [post.category.name] : [];
  };

  const getFeaturedImageUrl = () => {
    if (!post?.featured_image) return post?.thumbnail ? new URL(drawnPicture(post.thumbnail), window.location.origin).href : undefined;
    return post.featured_image.startsWith('http') 
      ? post.featured_image 
      : `${window.location.origin}${post.featured_image}`;
  };

  useSEO({
    title: post ? `${post.title} | Naqash Thaheem` : 'Loading...',
    description,
    type: 'article',
    image: getFeaturedImageUrl(),
    url: canonicalPath,
    author: post?.user?.name || 'Naqash Thaheem',
    publishedTime: post?.published_at,
    modifiedTime: post?.updated_at,
    keywords: getKeywords(),
    jsonLd: post && canonicalPath ? [
      contentSchema({ type: 'BlogPosting', title: post.title, description, path: canonicalPath, image: getFeaturedImageUrl(), published: post.published_at, modified: post.updated_at, section: post.category?.name, author: post.user?.name }),
      breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Blog', path: '/blog' }, { name: post.title, path: canonicalPath }]),
    ] : undefined,
  });

  useEffect(() => {
    if (!actualSlug) return;
    let current = true;
    setLoading(true);
    setError('');
    apiClient
      .get(`/posts/${actualSlug}`)
      .then((response) => current && setPost(response.data))
      .catch((err) => {
        // Joined with another article: go there, as the server does for a direct visit
        const moved = err.response?.data?.redirect_to;
        if (moved) {
          if (current) navigate(`/blog/${moved}`, { replace: true });
          return;
        }
        console.error('Error fetching post:', err);
        if (current) setError(err.response?.status === 404 ? 'missing' : 'failed');
      })
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [actualSlug, navigate]);

  // Three more articles, from the same topic first
  useEffect(() => {
    if (!post) return;
    let current = true;
    const list = (params: string) => apiClient.get(`/posts?per_page=4${params}`).then((r) => (Array.isArray(r.data?.data) ? (r.data.data as Post[]) : []));
    Promise.all([post.category ? list(`&category_id=${post.category.id}`) : [], list('')])
      .then(([same, latest]) => {
        if (!current) return;
        const found = new Map([...same, ...latest].filter((p) => p.id !== post.id).map((p) => [p.id, p]));
        setRelated([...found.values()].slice(0, 3));
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [post]);

  // An address such as #setup points to a heading that exists only now
  useEffect(() => {
    if (post && window.location.hash) document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView();
  }, [post]);

  // Some diagrams have a 3D or animated version; it is added to the finished text, which React does not write again
  useEffect(() => {
    if (loading || !article.current) return;
    const undo = [addGuideScenes(article.current), addClips(article.current)];
    return () => undo.forEach((step) => step());
  }, [body, loading]);

  if (loading) {
    return (
      <div className="hero-light flex min-h-[70vh] items-center justify-center" role="status">
        <span className="h-10 w-10 animate-spin rounded-full border-4 border-signal border-t-transparent" aria-hidden="true" />
        <span className="sr-only">Loading the article…</span>
      </div>
    );
  }

  if (error === 'missing') return <NotFound />;
  // The article exists, so this must not carry the 404 page's "noindex"
  if (error || !post) {
    return (
      <div className="hero-light flex min-h-[70vh] flex-col items-center justify-center px-5 text-center text-white">
        <h1 className="title-lg">This article did not load</h1>
        <p className="mt-4 text-lg text-slate-300">Please check your connection and try again.</p>
        <button type="button" onClick={() => window.location.reload()} className="mt-8 rounded-lg bg-signal px-6 py-3.5 font-semibold text-slate-950 transition-colors hover:bg-white">
          Try again
        </button>
      </div>
    );
  }

  const showContents = headings.length > 2;
  // "facing a ..." is a cut-off text from the import
  const lead = post.excerpt && !/(\.\.\.|…)\s*$/.test(post.excerpt) ? post.excerpt : '';
  const minutes = readingMinutes(post.content);
  const changed = longDate(post.updated_at) !== longDate(post.published_at);
  const picture = 'w-full rounded-xl object-cover shadow-2xl ring-1 ring-white/15 aspect-video';

  return (
    <article className="bg-white text-slate-900">
      <div className="reading-progress" aria-hidden="true" />

      <header className="hero-light overflow-hidden pb-14 pt-8 text-white sm:pb-20 sm:pt-12">
        <Container className="grid items-center gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
          <div className="min-w-0">
            <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Blog', path: '/blog' }, ...(post.category ? [{ name: post.category.name, path: `/blog?category=${post.category.id}` }] : [])]} />
            <h1 className="settle font-display text-3xl font-semibold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-4xl lg:text-5xl lg:leading-[1.08]">{post.title}</h1>
            {lead && <p className="settle mt-5 max-w-[62ch] text-lg leading-relaxed text-slate-300">{lead}</p>}
            <p className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-slate-300">
              <span>
                By{' '}
                <Link to="/about" className="font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">
                  {post.user?.name || 'Naqash Thaheem'}
                </Link>
              </span>
              <time dateTime={post.published_at}>{longDate(post.published_at)}</time>
              {changed && (
                <span>
                  Updated <time dateTime={post.updated_at}>{longDate(post.updated_at)}</time>
                </span>
              )}
              <span>{minutes} min read</span>
            </p>
          </div>
          {post.featured_image ? (
            <button
              type="button"
              onClick={() => pictureDialog.current?.showModal()}
              className="settle-fade block cursor-zoom-in rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-signal"
              aria-label="Show the picture in full size"
            >
              <img src={postPicture(post)} alt={post.title} width={1200} height={675} fetchPriority="high" decoding="async" className={picture} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = topicPicture(post); }} />
            </button>
          ) : (
            // The title stands beside it, so here the drawing comes without words
            <img src={post.thumbnail ? drawnPicture(post.thumbnail, '-art') : topicPicture(post)} alt="" width={1200} height={675} fetchPriority="high" decoding="async" className={`settle-fade ${picture}`} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = topicPicture(post); }} />
          )}
        </Container>
      </header>

      {post.featured_image && (
        <dialog
          ref={pictureDialog}
          aria-label={post.title}
          className="m-auto max-h-[92dvh] max-w-[min(94vw,1400px)] bg-transparent p-0 backdrop:bg-slate-950/85"
          // Browsers without closedby: every click outside the button closes it, the backdrop included
          onClick={() => pictureDialog.current?.close()}
        >
          <img src={postPicture(post)} alt={post.title} loading="lazy" className="max-h-[92dvh] w-full rounded-xl object-contain" />
          <button type="button" className="absolute right-3 top-3 rounded-lg bg-white px-4 py-2 font-semibold text-slate-950 shadow-lg">
            Close
          </button>
        </dialog>
      )}

      <Container className="grid gap-12 py-10 sm:py-14 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-16">
        <div className="min-w-0 lg:max-w-[46rem]">
          {showContents && (
            <details className="group mb-8 rounded-2xl bg-blue-50 p-5 lg:hidden">
              <summary className="cursor-pointer font-display text-lg font-semibold">In this article</summary>
              <div className="pt-4">
                <TableOfContents headings={headings} label="In this article, short list" />
              </div>
            </details>
          )}

          <AdPlacement position="content-top" className="mb-8" />

          <div ref={article} className="article-body prose prose-lg max-w-none" dangerouslySetInnerHTML={body} />

          {post.content.length > 2000 && <AdPlacement position="content-middle" className="my-10" />}

          {post.files && post.files.length > 0 && (
            <aside className="mt-10" aria-label="Article attachments">
              <FileList files={post.files} apiBaseUrl={API_CONFIG.BASE_URL} />
            </aside>
          )}

          {post.tags && post.tags.length > 0 && (
            <div className="mt-10 border-t border-slate-200 pt-6">
              <Tags items={post.tags.map((tag) => tag.name)} label="Post tags" />
            </div>
          )}

          <AdPlacement position="content-bottom" className="mt-10" />

          <RelatedLinks type="blog" slug={post.slug} />

          <div className="mt-12">
            <CommentSection commentableType="Post" commentableId={post.id} title="Comments" showTitle={true} />
          </div>
        </div>

        <aside className="flex flex-col gap-10">
          <div className="flex-1">
            <div className="space-y-8 lg:sticky lg:top-28">
              {showContents && (
                <div className="hidden lg:block">
                  <h2 className="mb-4 text-lg font-semibold">In this article</h2>
                  <div className="max-h-[50vh] overflow-y-auto">
                    <TableOfContents headings={headings} />
                  </div>
                </div>
              )}
              <div className="hero-light rounded-2xl p-6 text-white">
                <h2 className="text-xl font-semibold">Want this done for you?</h2>
                <p className="mt-2 text-slate-300">Tell me about your process, website or app. I will reply with questions and a first step.</p>
                <Link to={`/contact?source=${encodeURIComponent(`blog:${post.slug}`)}`} className="mt-5 inline-flex rounded-lg bg-signal px-5 py-3 font-semibold text-slate-950 transition-colors hover:bg-white">
                  Discuss your idea
                </Link>
              </div>
            </div>
          </div>
          <AdPlacement position="sidebar" />
        </aside>
      </Container>

      <Section tone="muted" labelledBy={related.length ? 'more-heading' : 'explore-heading'}>
        {related.length > 0 && (
          <>
            <SectionHeading id="more-heading" title="More articles" />
            <div className="mb-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((other) => (
                <PostCard key={other.id} post={other} />
              ))}
            </div>
          </>
        )}
        <nav aria-label="Explore more" className="space-y-10">
          <div>
            <h2 id="explore-heading" className="mb-4 text-2xl font-semibold">
              Free tools
            </h2>
            <LinkCards links={[...popularTools, { to: '/resources', label: 'All free tools' }]} />
          </div>
          <div>
            <h2 className="mb-4 text-2xl font-semibold">Work with me</h2>
            <LinkCards links={[...services.map((s) => ({ to: `/services/${s.slug}`, label: s.name })), { to: '/case-studies', label: 'Case studies' }]} />
          </div>
        </nav>
      </Section>

      <CtaBand />
    </article>
  );
}
