import { Link } from 'react-router-dom';
import { generateDateBasedUrl } from '../utils/urlHelpers';
import { drawnSet, postPicture, topicPicture } from './site/visualData';

interface Post {
  id: number;
  title: string;
  slug: string;
  excerpt?: string;
  featured_image?: string | null;
  thumbnail?: string | null;
  published_at: string;
  category: {
    id: number;
    name: string;
  };
  user: {
    name: string;
  };
}

interface PostCardProps {
  post: Post;
}

export function PostCard({ post }: PostCardProps) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 transition-shadow focus-within:ring-2 focus-within:ring-blue-600 hover:shadow-lg">
      <span className="block overflow-hidden bg-blue-50">
        <img
          srcSet={!post.featured_image && post.thumbnail ? drawnSet(post.thumbnail) : undefined}
          sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, calc(100vw - 2.5rem)"
          src={postPicture(post)}
          alt=""
          width={1200}
          height={675}
          className="aspect-video w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.04]"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.removeAttribute('srcset');
            e.currentTarget.src = topicPicture(post);
          }}
          loading="lazy"
          decoding="async"
        />
      </span>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex flex-wrap gap-x-3 text-sm text-slate-500">
          <span className="font-semibold text-blue-700">{post.category?.name}</span>
          <time dateTime={post.published_at}>{new Date(post.published_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}</time>
        </p>
        <h2 className="mt-2 text-xl font-semibold leading-snug text-slate-900 group-hover:text-blue-700">
          {/* The link covers the whole card */}
          <Link to={generateDateBasedUrl('blog', post.slug, post.published_at)} className="outline-none after:absolute after:inset-0">
            {post.title}
          </Link>
        </h2>
        <p className="mt-2 line-clamp-3 text-slate-600">{post.excerpt}</p>
      </div>
    </article>
  );
}
